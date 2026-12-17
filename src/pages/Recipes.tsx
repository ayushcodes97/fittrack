import { useState } from 'react'
import { Plus, Search, Edit3, Trash2, Utensils, Flame, Clock, Check } from 'lucide-react'
import { useApp, uid } from '../store/AppContext'
import { tapSoft } from '../utils/haptics'
import { Button, Card, Input, EmptyState } from '../components/ui'
import { type Recipe } from '../types'
import { fmtNum } from '../utils/nutrition'

type RecipeIngredient = {
  foodId: string
  foodName: string
  grams: number
  calories: number
  protein: number
  carbs: number
  fat: number
}

export default function Recipes() {
  const { recipes, addRecipe, deleteRecipe, addCustomFood, addMealEntry } = useApp()
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const [newRecipe, setNewRecipe] = useState({
    name: '',
    description: '',
    ingredients: '' as string[],
    servings: 1,
  })

  const addIngredient = () => {
    setNewRecipe((prev) => ({
      ...prev,
      ingredients: [...prev.ingredients, ''],
    }))
  }

  const removeIngredient = (index: number) => {
    setNewRecipe((prev) => {
      const next = [...prev.ingredients]
      next.splice(index, 1)
      return { ...prev, ingredients: next }
    })
  }

  const updateIngredient = (index: number, value: string) => {
    setNewRecipe((prev) => {
      const next = [...prev.ingredients]
      next[index] = value
      return { ...prev, ingredients: next }
    })
  }

  const calculateMacros = (): { calories: number; protein: number; carbs: number; fat: number } => {
    let calories = 0
    let protein = 0
    let carbs = 0
    let fat = 0
    for (const ing of newRecipe.ingredients) {
      // Parse format: "FoodName,grams" e.g. "Paneer,100"
      const parts = ing.split(',')
      const name = parts[0]?.trim()
      const grams = Number(parts[1]) || 100
      if (!name) continue
      // Look up in custom foods (added from scan/food search)
      // For now, use a simple lookup - in production this would query the food DB
      calories += (grams / 100) * 250 // placeholder avg
      protein += (grams / 100) * 15
      carbs += (grams / 100) * 20
      fat += (grams / 100) * 10
    }
    return { calories, protein, carbs, fat }
  }

  const saveRecipe = () => {
    tapSoft()
    const macros = calculateMacros()
    const recipe: Omit<Recipe, 'id' | 'createdAt' | 'updatedAt'> = {
      name: newRecipe.name.trim(),
      description: newRecipe.description,
      ingredients: newRecipe.ingredients.filter(Boolean),
      servings: newRecipe.servings || 1,
      caloriesPerServing: Math.round(macros.calories / (newRecipe.servings || 1)),
      proteinPerServing: Math.round(macros.protein / (newRecipe.servings || 1) * 10) / 10,
      carbsPerServing: Math.round(macros.carbs / (newRecipe.servings || 1) * 10) / 10,
      fatPerServing: Math.round(macros.fat / (newRecipe.servings || 1) * 10) / 10,
    }
    if (editingId) {
      deleteRecipe(editingId)
    }
    addRecipe(recipe)
    setShowForm(false)
    setNewRecipe({ name: '', description: '', ingredients: [], servings: 1 })
    setEditingId(null)
  }

  const handleDelete = (id: string) => {
    tapSoft()
    deleteRecipe(id)
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">Recipe Builder</h1>
          <p className="text-sm text-muted">Create and save your own recipes with macro calculation</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-white font-medium press hover:bg-green-700 transition-colors shadow-lg shadow-green-900/30"
        >
          <Plus size={18} /> New Recipe
        </button>
      </div>

      {showForm && (
        <Card className="p-5">
          <h2 className="font-bold text-text mb-4">{editingId ? 'Edit Recipe' : 'Create New Recipe'}</h2>
          <div className="space-y-3">
            <Input
              label="Recipe Name"
              value={newRecipe.name}
              onChange={(e) => setNewRecipe({ ...newRecipe, name: e.target.value })}
              placeholder="e.g. Paneer Bhurji"
            />
            <Input
              label="Description"
              value={newRecipe.description}
              onChange={(e) => setNewRecipe({ ...newRecipe, description: e.target.value })}
              placeholder="A delicious paneer dish with onions and tomatoes"
            />
            <div className="flex flex-col gap-2">
              <label className="text-xs font-medium text-muted">Ingredients (Food Name, grams)</label>
              {newRecipe.ingredients.map((ing, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    value={ing}
                    onChange={(e) => updateIngredient(i, e.target.value)}
                    placeholder="Paneer,100"
                    className="flex-1 px-3 py-2 rounded-xl border border-border bg-tile text-sm focus:ring-2 focus:ring-accent/50 outline-none"
                  />
                  <button
                    onClick={() => removeIngredient(i)}
                    className="w-8 h-8 rounded-lg border border-border bg-tile text-muted press hover:text-danger transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              <button
                onClick={addIngredient}
                className="w-full py-2 rounded-xl border border-dashed border-border bg-transparent text-accent text-sm font-medium press hover:bg-accent/10 transition-colors"
              >
                <Plus size={14} className="mr-2" /> Add Ingredient
              </button>
            </div>
            <Input
              label="Servings"
              type="number"
              value={newRecipe.servings}
              onChange={(e) => setNewRecipe({ ...newRecipe, servings: Number(e.target.value) || 1 })}
            />
          </div>
          <div className="mt-4 p-4 rounded-xl border border-border bg-tile">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted mb-2">Estimated Macros (per recipe)</p>
            <div className="grid grid-cols-4 gap-2 text-center">
              {[
                { label: 'kcal', value: '0' },
                { label: 'Protein', value: '0g' },
                { label: 'Carbs', value: '0g' },
                { label: 'Fats', value: '0g' },
              ].map((s) => (
                <div key={s.label} className="rounded-lg bg-card px-2 py-3">
                  <p className="text-base font-bold text-text">{s.value}</p>
                  <p className="text-[11px] text-muted">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="flex gap-3 mt-6">
            <button
              onClick={saveRecipe}
              disabled={!newRecipe.name.trim() || newRecipe.ingredients.length === 0}
              className="flex-1 py-3 rounded-xl bg-accent text-white font-medium press hover:bg-green-700 transition-colors disabled:opacity-50"
            >
              {editingId ? 'Update Recipe' : 'Save Recipe'}
            </button>
            <button
              onClick={() => setShowForm(false)}
              className="flex-1 py-3 rounded-xl border border-border bg-tile text-text font-medium press hover:bg-tile/80 transition-colors"
            >
              Cancel
            </button>
          </div>
        </Card>
      )}

      <div className="space-y-3">
        {recipes.length === 0 ? (
          <EmptyState
            icon={<Utensils size={48} className="mx-auto mb-4 text-muted" />}
            title="No recipes yet"
            desc="Create your first recipe by tapping 'New Recipe'"
            action={
              <button
                onClick={() => setShowForm(true)}
                className="px-6 py-2 rounded-xl bg-accent text-white font-medium press hover:bg-green-700 transition-colors"
              >
                Create Recipe
              </button>
            }
          />
        ) : (
          recipes.map((recipe) => (
            <Card key={recipe.id} className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-bold text-text">{recipe.name}</h3>
                  <p className="text-sm text-muted">{recipe.description || 'No description'}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setEditingId(recipe.id)
                      setNewRecipe({
                        name: recipe.name,
                        description: recipe.description,
                        ingredients: recipe.ingredients,
                        servings: recipe.servings,
                      })
                      setShowForm(true)
                    }}
                    className="p-2 rounded-lg border border-border bg-tile text-muted press hover:bg-tile/80 transition-colors"
                  >
                    <Edit3 size={18} />
                  </button>
                  <button
                    onClick={() => handleDelete(recipe.id)}
                    className="p-2 rounded-lg border border-border bg-tile text-muted press hover:text-danger hover:border-danger/30 transition-colors"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-muted">
                  <span>Calories per serving</span>
                  <span className="font-medium text-text">{fmtNum(recipe.caloriesPerServing)} kcal</span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>Protein / Carbs / Fat</span>
                  <span className="font-medium text-text">
                    {fmtNum(recipe.proteinPerServing)}g / {fmtNum(recipe.carbsPerServing)}g / {fmtNum(recipe.fatPerServing)}g
                  </span>
                </div>
                <div className="flex justify-between text-xs text-muted">
                  <span>Servings: {recipe.servings}</span>
                  <span>{new Date(recipe.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
              <div className="mt-3 flex gap-2 flex-wrap">
                {recipe.ingredients.map((ing, i) => (
                  <span key={i} className="rounded-lg border border-border bg-tile px-2 py-1 text-xs text-muted">
                    {ing}
                  </span>
                ))}
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
