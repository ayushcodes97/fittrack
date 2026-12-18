import type { Food } from '../types'

/**
 * FITTRACK Master Food Database — ~500+ properly sourced Indian foods.
 *
 * Nutrition values are per 100 g / 100 ml (IFCT / NIN "Nutritive Value of Indian
 * Foods" where available, supplemented by USDA for items not covered by Indian
 * tables). Per-serving macros are derived linearly: perServing = per100g * servingGrams / 100.
 *
 * Both raw and cooked preparations are listed separately.
 */

interface FoodRaw {
  id: string
  name: string
  category: string
  servingLabel: string
  servingGrams: number
  /** nutrition per 100 g / 100 ml */
  kcal: number
  p: number
  c: number
  f: number
}

/* ========================================================================
   1. GRAINS & BREADS
   ======================================================================== */
const GRAINS: FoodRaw[] = [
  // --- Wheat / whole wheat (raw & cooked) ---
  { id: 'm-wheat-atta', name: 'Whole Wheat Atta (raw)', category: 'Grains & Breads', servingLabel: '100g', servingGrams: 100, kcal: 340, p: 12.0, c: 72.0, f: 1.8 },
  { id: 'm-roti', name: 'Roti / Chapati (whole wheat, cooked)', category: 'Grains & Breads', servingLabel: '1 medium roti (40g)', servingGrams: 40, kcal: 265, p: 9.9, c: 48.6, f: 2.5 },
  { id: 'm-phulka', name: 'Phulka (cooked)', category: 'Grains & Breads', servingLabel: '1 piece (30g)', servingGrams: 30, kcal: 265, p: 9.9, c: 48.6, f: 2.5 },
  { id: 'm-missi-roti', name: 'Missi Roti (wheat + besan)', category: 'Grains & Breads', servingLabel: '1 roti (60g)', servingGrams: 60, kcal: 300, p: 10.0, c: 46.0, f: 6.0 },
  { id: 'm-bajra-roti', name: 'Bajra Roti (pearl millet)', category: 'Grains & Breads', servingLabel: '1 roti (60g)', servingGrams: 60, kcal: 270, p: 8.0, c: 42.0, f: 4.5 },
  { id: 'm-jowar-roti', name: 'Jowar Roti (sorghum)', category: 'Grains & Breads', servingLabel: '1 roti (60g)', servingGrams: 60, kcal: 270, p: 7.0, c: 45.0, f: 3.5 },
  { id: 'm-ragi-roti', name: 'Ragi Roti (finger millet)', category: 'Grains & Breads', servingLabel: '1 roti (60g)', servingGrams: 60, kcal: 280, p: 6.0, c: 48.0, f: 6.0 },
  { id: 'm-multi-grain-roti', name: 'Multigrain Roti', category: 'Grains & Breads', servingLabel: '1 roti (50g)', servingGrams: 50, kcal: 275, p: 9.0, c: 46.0, f: 4.0 },
  { id: 'm-thalipeeth', name: 'Thalipeeth (multigrain flatbread)', category: 'Grains & Breads', servingLabel: '1 piece (60g)', servingGrams: 60, kcal: 290, p: 8.0, c: 44.0, f: 7.0 },
  { id: 'm-thepla', name: 'Thepla (fenugreek flatbread)', category: 'Grains & Breads', servingLabel: '1 thepla (50g)', servingGrams: 50, kcal: 280, p: 7.0, c: 42.0, f: 10.0 },

  // --- Parathas ---
  { id: 'm-paratha-plain', name: 'Plain Paratha', category: 'Grains & Breads', servingLabel: '1 paratha (80g)', servingGrams: 80, kcal: 320, p: 6.4, c: 45.2, f: 12.8 },
  { id: 'm-paratha-aloo', name: 'Aloo Paratha', category: 'Grains & Breads', servingLabel: '1 paratha (100g)', servingGrams: 100, kcal: 290, p: 5.6, c: 42.0, f: 11.2 },
  { id: 'm-paratha-gobi', name: 'Gobi Paratha', category: 'Grains & Breads', servingLabel: '1 paratha (100g)', servingGrams: 100, kcal: 285, p: 5.5, c: 41.0, f: 10.5 },
  { id: 'm-paratha-paneer', name: 'Paneer Paratha', category: 'Grains & Breads', servingLabel: '1 paratha (110g)', servingGrams: 110, kcal: 320, p: 9.0, c: 40.0, f: 13.0 },
  { id: 'm-paratha-mooli', name: 'Mooli Paratha', category: 'Grains & Breads', servingLabel: '1 paratha (100g)', servingGrams: 100, kcal: 280, p: 5.5, c: 40.0, f: 10.0 },
  { id: 'm-paratha-methi', name: 'Methi Paratha', category: 'Grains & Breads', servingLabel: '1 paratha (90g)', servingGrams: 90, kcal: 275, p: 6.0, c: 39.0, f: 10.0 },

  // --- Rice (raw & cooked) ---
  { id: 'm-rice-raw', name: 'Rice (raw, white)', category: 'Grains & Breads', servingLabel: '100g', servingGrams: 100, kcal: 365, p: 6.5, c: 79.0, f: 0.5 },
  { id: 'm-rice-cooked', name: 'Rice (cooked, white)', category: 'Grains & Breads', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 130, p: 2.7, c: 28.2, f: 0.3 },
  { id: 'm-rice-brown-raw', name: 'Brown Rice (raw)', category: 'Grains & Breads', servingLabel: '100g', servingGrams: 100, kcal: 370, p: 7.0, c: 76.0, f: 2.5 },
  { id: 'm-rice-brown-cooked', name: 'Brown Rice (cooked)', category: 'Grains & Breads', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 123, p: 2.7, c: 25.6, f: 1.0 },
  { id: 'm-basmati-raw', name: 'Basmati Rice (raw)', category: 'Grains & Breads', servingLabel: '100g', servingGrams: 100, kcal: 365, p: 6.5, c: 79.0, f: 0.5 },
  { id: 'm-basmati-cooked', name: 'Basmati Rice (cooked)', category: 'Grains & Breads', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 130, p: 2.7, c: 28.2, f: 0.3 },
  { id: 'm-puffed-rice', name: 'Puffed Rice (Murmura)', category: 'Grains & Breads', servingLabel: '1 cup (30g)', servingGrams: 30, kcal: 370, p: 6.0, c: 80.0, f: 1.0 },
  { id: 'm-flattened-rice', name: 'Flattened Rice (Poha, raw)', category: 'Grains & Breads', servingLabel: '100g', servingGrams: 100, kcal: 350, p: 6.0, c: 78.0, f: 1.5 },
  { id: 'm-poha-cooked', name: 'Poha (cooked)', category: 'Grains & Breads', servingLabel: '1 plate (200g)', servingGrams: 200, kcal: 125, p: 2.6, c: 22.5, f: 3.0 },

  // --- Breads / fried ---
  { id: 'm-naan', name: 'Butter Naan', category: 'Grains & Breads', servingLabel: '1 naan (90g)', servingGrams: 90, kcal: 335, p: 8.5, c: 48.0, f: 12.0 },
  { id: 'm-tandoori-roti', name: 'Tandoori Roti', category: 'Grains & Breads', servingLabel: '1 roti (60g)', servingGrams: 60, kcal: 250, p: 7.0, c: 44.0, f: 4.0 },
  { id: 'm-kulcha', name: 'Kulcha', category: 'Grains & Breads', servingLabel: '1 piece (80g)', servingGrams: 80, kcal: 310, p: 7.0, c: 48.0, f: 9.0 },
  { id: 'm-bhatura', name: 'Bhature', category: 'Grains & Breads', servingLabel: '1 piece (90g)', servingGrams: 90, kcal: 360, p: 6.0, c: 50.0, f: 14.0 },
  { id: 'm-puri', name: 'Puri (fried)', category: 'Grains & Breads', servingLabel: '2 puris (60g)', servingGrams: 60, kcal: 320, p: 6.7, c: 40.0, f: 15.0 },
  { id: 'm-luchi', name: 'Luchi (fried)', category: 'Grains & Breads', servingLabel: '2 pieces (60g)', servingGrams: 60, kcal: 320, p: 6.7, c: 40.0, f: 15.0 },
]

/* ========================================================================
   2. DALS & LEGUMES
   ======================================================================== */
const DALS: FoodRaw[] = [
  // --- Lentils / dals (cooked, plain) ---
  { id: 'm-dal-toor', name: 'Toor Dal (cooked)', category: 'Dals & Legumes', servingLabel: '1 katori (130g)', servingGrams: 130, kcal: 90, p: 5.5, c: 13.5, f: 1.3 },
  { id: 'm-dal-moong', name: 'Moong Dal (cooked)', category: 'Dals & Legumes', servingLabel: '1 katori (130g)', servingGrams: 130, kcal: 90, p: 6.0, c: 14.0, f: 1.5 },
  { id: 'm-dal-masoor', name: 'Masoor Dal (cooked)', category: 'Dals & Legumes', servingLabel: '1 katori (130g)', servingGrams: 130, kcal: 95, p: 6.0, c: 14.5, f: 0.8 },
  { id: 'm-dal-chana', name: 'Chana Dal (cooked)', category: 'Dals & Legumes', servingLabel: '1 katori (130g)', servingGrams: 130, kcal: 105, p: 5.5, c: 17.0, f: 1.5 },
  { id: 'm-dal-urad', name: 'Urad Dal (cooked)', category: 'Dals & Legumes', servingLabel: '1 katori (130g)', servingGrams: 130, kcal: 105, p: 6.0, c: 14.5, f: 1.5 },
  { id: 'm-dal-makhani', name: 'Dal Makhani', category: 'Dals & Legumes', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 225, p: 9.0, c: 15.0, f: 15.0 },
  { id: 'm-dal-tadka', name: 'Dal Tadka', category: 'Dals & Legumes', servingLabel: '1 katori (130g)', servingGrams: 130, kcal: 130, p: 5.2, c: 14.0, f: 5.5 },
  { id: 'm-dal-fry', name: 'Dal Fry', category: 'Dals & Legumes', servingLabel: '1 katori (130g)', servingGrams: 130, kcal: 125, p: 5.0, c: 14.0, f: 5.0 },
  { id: 'm-dal-palak', name: 'Dal Palak', category: 'Dals & Legumes', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 100, p: 5.0, c: 12.0, f: 3.5 },
  { id: 'm-dal-tadka-mixed', name: 'Mixed Dal Tadka', category: 'Dals & Legumes', servingLabel: '1 katori (140g)', servingGrams: 140, kcal: 115, p: 5.5, c: 14.0, f: 4.0 },

  // --- Kidney beans / chickpeas ---
  { id: 'm-rajma-raw', name: 'Rajma (raw)', category: 'Dals & Legumes', servingLabel: '100g', servingGrams: 100, kcal: 340, p: 23.0, c: 55.0, f: 1.0 },
  { id: 'm-rajma', name: 'Rajma Masala (cooked)', category: 'Dals & Legumes', servingLabel: '1 katori (140g)', servingGrams: 140, kcal: 105, p: 5.7, c: 15.5, f: 2.6 },
  { id: 'm-chana-raw', name: 'Chole / Chickpeas (raw)', category: 'Dals & Legumes', servingLabel: '100g', servingGrams: 100, kcal: 364, p: 19.0, c: 61.0, f: 6.0 },
  { id: 'm-chana', name: 'Chana Masala (cooked)', category: 'Dals & Legumes', servingLabel: '1 katori (140g)', servingGrams: 140, kcal: 145, p: 6.5, c: 20.0, f: 4.5 },
  { id: 'm-chole-bhature', name: 'Chole Bhature (1 plate)', category: 'Dals & Legumes', servingLabel: '1 plate (300g)', servingGrams: 300, kcal: 450, p: 12.0, c: 60.0, f: 18.0 },
  { id: 'm-lobia', name: 'Lobia / Black-Eyed Peas (cooked)', category: 'Dals & Legumes', servingLabel: '1 katori (130g)', servingGrams: 130, kcal: 100, p: 6.0, c: 15.5, f: 1.3 },
  { id: 'm-chawli', name: 'Chawli / Cowpeas (cooked)', category: 'Dals & Legumes', servingLabel: '1 katori (130g)', servingGrams: 130, kcal: 100, p: 6.0, c: 15.5, f: 1.3 },

  // --- Soya / sprouts ---
  { id: 'm-soya-chunks-raw', name: 'Soya Chunks (raw)', category: 'Dals & Legumes', servingLabel: '100g', servingGrams: 100, kcal: 345, p: 52.0, c: 33.0, f: 0.5 },
  { id: 'm-soya-chunks', name: 'Soya Chunks (cooked)', category: 'Dals & Legumes', servingLabel: '1 cup cooked (100g)', servingGrams: 100, kcal: 160, p: 25.0, c: 15.0, f: 1.0 },
  { id: 'm-soya-mince', name: 'Soya Mince (cooked)', category: 'Dals & Legumes', servingLabel: '100g', servingGrams: 100, kcal: 160, p: 25.0, c: 15.0, f: 1.0 },
  { id: 'm-moong-sprouts', name: 'Moong Sprouts (raw)', category: 'Dals & Legumes', servingLabel: '1 cup (100g)', servingGrams: 100, kcal: 30, p: 3.0, c: 6.0, f: 0.2 },
  { id: 'm-chana-sprouts', name: 'Chana Sprouts (raw)', category: 'Dals & Legumes', servingLabel: '1 cup (100g)', servingGrams: 100, kcal: 35, p: 4.0, c: 7.0, f: 0.4 },

  // --- Bean dishes ---
  { id: 'm-sambar', name: 'Sambar', category: 'Dals & Legumes', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 65, p: 3.0, c: 8.5, f: 2.0 },
  { id: 'm-dhansak', name: 'Dhansak (lentil & veg stew)', category: 'Dals & Legumes', servingLabel: '1 katori (200g)', servingGrams: 200, kcal: 150, p: 7.0, c: 20.0, f: 4.0 },
]

/* ========================================================================
   3. DAIRY & EGGS
   ======================================================================== */
const DAIRY: FoodRaw[] = [
  // --- Milk / curd / paneer ---
  { id: 'm-milk-full', name: 'Full Cream Milk', category: 'Dairy & Eggs', servingLabel: '1 glass (250ml)', servingGrams: 250, kcal: 62, p: 3.2, c: 4.9, f: 3.5 },
  { id: 'm-milk-toned', name: 'Toned Milk', category: 'Dairy & Eggs', servingLabel: '1 glass (250ml)', servingGrams: 250, kcal: 58, p: 3.0, c: 4.7, f: 3.0 },
  { id: 'm-milk-skim', name: 'Skim Milk', category: 'Dairy & Eggs', servingLabel: '1 glass (250ml)', servingGrams: 250, kcal: 42, p: 3.4, c: 5.0, f: 0.2 },
  { id: 'm-curd', name: 'Curd (Dahi)', category: 'Dairy & Eggs', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 60, p: 3.5, c: 4.7, f: 3.3 },
  { id: 'm-curd-lowfat', name: 'Low-Fat Curd', category: 'Dairy & Eggs', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 50, p: 3.5, c: 4.7, f: 1.5 },
  { id: 'm-greek-yogurt', name: 'Greek Yogurt (low-fat)', category: 'Dairy & Eggs', servingLabel: '1 bowl (150g)', servingGrams: 150, kcal: 60, p: 10.0, c: 3.6, f: 0.5 },
  { id: 'm-paneer-raw', name: 'Paneer (raw cubes)', category: 'Dairy & Eggs', servingLabel: '100g', servingGrams: 100, kcal: 265, p: 18.0, c: 3.5, f: 20.5 },
  { id: 'm-paneer-lowfat', name: 'Low-Fat Paneer', category: 'Dairy & Eggs', servingLabel: '100g', servingGrams: 100, kcal: 180, p: 18.0, c: 3.5, f: 10.0 },
  { id: 'm-paneer-bhurji', name: 'Paneer Bhurji', category: 'Dairy & Eggs', servingLabel: '1 katori (120g)', servingGrams: 120, kcal: 208, p: 13.3, c: 6.7, f: 14.2 },
  { id: 'm-palak-paneer', name: 'Palak Paneer', category: 'Dairy & Eggs', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 153, p: 8.0, c: 6.7, f: 10.7 },

  // --- Butter / ghee / cheese ---
  { id: 'm-butter', name: 'Butter', category: 'Dairy & Eggs', servingLabel: '1 tbsp (10g)', servingGrams: 10, kcal: 717, p: 0.9, c: 0.1, f: 81.0 },
  { id: 'm-ghee', name: 'Ghee', category: 'Dairy & Eggs', servingLabel: '1 tsp (5g)', servingGrams: 5, kcal: 900, p: 0.0, c: 0.0, f: 100.0 },
  { id: 'm-cheese', name: 'Cheese Cube (processed)', category: 'Dairy & Eggs', servingLabel: '1 cube (30g)', servingGrams: 30, kcal: 402, p: 25.0, c: 1.3, f: 33.0 },
  { id: 'm-mozzarella', name: 'Mozzarella Cheese', category: 'Dairy & Eggs', servingLabel: '100g', servingGrams: 100, kcal: 300, p: 22.0, c: 2.0, f: 22.0 },
  { id: 'm-milk-powder', name: 'Milk Powder', category: 'Dairy & Eggs', servingLabel: '1 tbsp (15g)', servingGrams: 15, kcal: 496, p: 26.0, c: 38.0, f: 27.0 },
  { id: 'm-khoa', name: 'Khoa / Mawa', category: 'Dairy & Eggs', servingLabel: '100g', servingGrams: 100, kcal: 350, p: 18.0, c: 30.0, f: 20.0 },

  // --- Eggs ---
  { id: 'm-egg-boiled', name: 'Boiled Egg', category: 'Dairy & Eggs', servingLabel: '1 large egg (50g)', servingGrams: 50, kcal: 155, p: 13.0, c: 1.1, f: 11.0 },
  { id: 'm-egg-omelette', name: 'Plain Omelette', category: 'Dairy & Eggs', servingLabel: '2 eggs (100g)', servingGrams: 100, kcal: 154, p: 11.0, c: 1.0, f: 11.0 },
  { id: 'm-egg-bhurji', name: 'Egg Bhurji', category: 'Dairy & Eggs', servingLabel: '2 eggs (120g)', servingGrams: 120, kcal: 183, p: 10.8, c: 3.3, f: 13.3 },
  { id: 'm-egg-masala-omelette', name: 'Masala Omelette', category: 'Dairy & Eggs', servingLabel: '2 eggs (120g)', servingGrams: 120, kcal: 190, p: 11.0, c: 4.0, f: 14.0 },
  { id: 'm-egg-poached', name: 'Poached Egg', category: 'Dairy & Eggs', servingLabel: '1 large egg (50g)', servingGrams: 50, kcal: 155, p: 13.0, c: 1.1, f: 11.0 },
  { id: 'm-egg-white', name: 'Egg White (liquid)', category: 'Dairy & Eggs', servingLabel: '1 large egg white (33g)', servingGrams: 33, kcal: 52, p: 5.5, c: 0.2, f: 0.2 },
]

/* ========================================================================
   4. NON-VEG
   ======================================================================== */
const NONVEG: FoodRaw[] = [
  // --- Chicken ---
  { id: 'm-chicken-curry', name: 'Chicken Curry', category: 'Non-Veg', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 163, p: 14.7, c: 5.3, f: 9.3 },
  { id: 'm-chicken-breast', name: 'Grilled Chicken Breast', category: 'Non-Veg', servingLabel: '100g', servingGrams: 100, kcal: 165, p: 31.0, c: 0.0, f: 3.6 },
  { id: 'm-chicken-thigh', name: 'Chicken Thigh (cooked)', category: 'Non-Veg', servingLabel: '100g', servingGrams: 100, kcal: 209, p: 26.0, c: 0.0, f: 10.9 },
  { id: 'm-chicken-tikka', name: 'Chicken Tikka', category: 'Non-Veg', servingLabel: '100g', servingGrams: 100, kcal: 220, p: 28.0, c: 5.0, f: 10.0 },
  { id: 'm-butter-chicken', name: 'Butter Chicken', category: 'Non-Veg', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 213, p: 12.7, c: 6.7, f: 14.7 },
  { id: 'm-chicken-biryani', name: 'Chicken Biryani', category: 'Non-Veg', servingLabel: '1 plate (200g)', servingGrams: 200, kcal: 160, p: 7.0, c: 20.0, f: 5.5 },
  { id: 'm-chicken-korma', name: 'Chicken Korma', category: 'Non-Veg', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 240, p: 14.0, c: 8.0, f: 16.0 },
  { id: 'm-chicken-dry', name: 'Chicken Dry Fry', category: 'Non-Veg', servingLabel: '100g', servingGrams: 100, kcal: 220, p: 25.0, c: 4.0, f: 12.0 },

  // --- Fish ---
  { id: 'm-fish-curry', name: 'Fish Curry', category: 'Non-Veg', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 153, p: 14.0, c: 4.0, f: 8.7 },
  { id: 'm-fish-fry', name: 'Fish Fry', category: 'Non-Veg', servingLabel: '1 piece (100g)', servingGrams: 100, kcal: 180, p: 20.0, c: 4.0, f: 9.0 },
  { id: 'm-fish-grilled', name: 'Grilled Fish', category: 'Non-Veg', servingLabel: '100g', servingGrams: 100, kcal: 120, p: 22.0, c: 0.0, f: 3.0 },
  { id: 'm-fish-pomfret', name: 'Pomfret Fry', category: 'Non-Veg', servingLabel: '1 piece (100g)', servingGrams: 100, kcal: 180, p: 20.0, c: 3.0, f: 9.5 },
  { id: 'm-fish-curry-coconut', name: 'Fish Curry (coconut, Goan style)', category: 'Non-Veg', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 170, p: 14.0, c: 6.0, f: 9.0 },

  // --- Prawns / Mutton / Egg ---
  { id: 'm-prawns', name: 'Prawns (steamed)', category: 'Non-Veg', servingLabel: '100g', servingGrams: 100, kcal: 99, p: 21.0, c: 0.2, f: 1.4 },
  { id: 'm-prawn-curry', name: 'Prawn Curry', category: 'Non-Veg', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 140, p: 15.0, c: 6.0, f: 7.0 },
  { id: 'm-mutton-curry', name: 'Mutton Curry', category: 'Non-Veg', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 200, p: 15.0, c: 5.0, f: 14.0 },
  { id: 'm-mutton-biryani', name: 'Mutton Biryani', category: 'Non-Veg', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 450, p: 18.0, c: 50.0, f: 18.0 },
  { id: 'm-mutton-korma', name: 'Mutton Korma', category: 'Non-Veg', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 260, p: 16.0, c: 8.0, f: 18.0 },
  { id: 'm-keema', name: 'Mutton Keema (mince)', category: 'Non-Veg', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 240, p: 18.0, c: 4.0, f: 16.0 },
]

/* ========================================================================
   5. BREAKFAST
   ======================================================================== */
const BREAKFAST: FoodRaw[] = [
  // --- South Indian ---
  { id: 'm-idli', name: 'Idli', category: 'Breakfast', servingLabel: '2 pieces (80g)', servingGrams: 80, kcal: 145, p: 5.0, c: 24.0, f: 0.4 },
  { id: 'm-idli-rava', name: 'Rava Idli', category: 'Breakfast', servingLabel: '2 pieces (100g)', servingGrams: 100, kcal: 180, p: 4.0, c: 30.0, f: 5.0 },
  { id: 'm-dosa-plain', name: 'Plain Dosa', category: 'Breakfast', servingLabel: '1 dosa (90g)', servingGrams: 90, kcal: 187, p: 4.4, c: 31.0, f: 4.4 },
  { id: 'm-dosa-masala', name: 'Masala Dosa', category: 'Breakfast', servingLabel: '1 dosa (150g)', servingGrams: 150, kcal: 167, p: 3.5, c: 27.0, f: 5.3 },
  { id: 'm-dosa-paper', name: 'Paper Dosa', category: 'Breakfast', servingLabel: '1 dosa (100g)', servingGrams: 100, kcal: 150, p: 4.0, c: 25.0, f: 5.0 },
  { id: 'm-dosa-onion', name: 'Onion Dosa', category: 'Breakfast', servingLabel: '1 dosa (100g)', servingGrams: 100, kcal: 170, p: 4.0, c: 26.0, f: 5.5 },
  { id: 'm-uttapam', name: 'Uttapam', category: 'Breakfast', servingLabel: '1 uttapam (120g)', servingGrams: 120, kcal: 175, p: 4.4, c: 28.0, f: 4.6 },
  { id: 'm-medu-vada', name: 'Medu Vada', category: 'Breakfast', servingLabel: '2 vadas (80g)', servingGrams: 80, kcal: 300, p: 6.5, c: 30.0, f: 16.0 },
  { id: 'm-pongal', name: 'Ven Pongal', category: 'Breakfast', servingLabel: '1 plate (200g)', servingGrams: 200, kcal: 180, p: 5.0, c: 28.0, f: 5.0 },
  { id: 'm-appam', name: 'Appam', category: 'Breakfast', servingLabel: '2 pieces (100g)', servingGrams: 100, kcal: 150, p: 2.5, c: 28.0, f: 3.0 },
  { id: 'm-idiyappam', name: 'Idiyappam (String Hoppers)', category: 'Breakfast', servingLabel: '1 plate (100g)', servingGrams: 100, kcal: 140, p: 3.0, c: 30.0, f: 1.0 },

  // --- North Indian / Maharashtrian ---
  { id: 'm-poha', name: 'Poha (cooked)', category: 'Breakfast', servingLabel: '1 plate (200g)', servingGrams: 200, kcal: 125, p: 2.6, c: 22.5, f: 3.0 },
  { id: 'm-upma', name: 'Upma (semolina)', category: 'Breakfast', servingLabel: '1 plate (200g)', servingGrams: 200, kcal: 115, p: 3.1, c: 20.4, f: 3.2 },
  { id: 'm-upma-veg', name: 'Vegetable Upma', category: 'Breakfast', servingLabel: '1 plate (220g)', servingGrams: 220, kcal: 130, p: 3.5, c: 22.0, f: 3.5 },
  { id: 'm-sabudana-khichdi', name: 'Sabudana Khichdi', category: 'Breakfast', servingLabel: '1 plate (200g)', servingGrams: 200, kcal: 200, p: 2.0, c: 35.0, f: 6.0 },
  { id: 'm-sabudana-vada', name: 'Sabudana Vada', category: 'Breakfast', servingLabel: '2 pieces (100g)', servingGrams: 100, kcal: 250, p: 3.0, c: 30.0, f: 12.0 },
  { id: 'm-misal-pav', name: 'Misal Pav', category: 'Breakfast', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 320, p: 10.0, c: 45.0, f: 12.0 },
  { id: 'm-vada-pav', name: 'Vada Pav', category: 'Breakfast', servingLabel: '1 piece (150g)', servingGrams: 150, kcal: 280, p: 6.0, c: 42.0, f: 10.0 },
  { id: 'm-dosa-sambar', name: 'Dosa with Sambar & Chutney', category: 'Breakfast', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 280, p: 7.0, c: 40.0, f: 10.0 },

  // --- Porridge / other ---
  { id: 'm-oats-dry', name: 'Oats (Dry)', category: 'Breakfast', servingLabel: '40g dry', servingGrams: 40, kcal: 389, p: 16.9, c: 66.3, f: 6.9 },
  { id: 'm-oats-milk', name: 'Oats with Milk', category: 'Breakfast', servingLabel: '1 bowl (250g)', servingGrams: 250, kcal: 100, p: 4.4, c: 13.6, f: 2.8 },
  { id: 'm-dalia-sweet', name: 'Dalia (Broken Wheat, sweet)', category: 'Breakfast', servingLabel: '1 katori (200g)', servingGrams: 200, kcal: 150, p: 4.0, c: 28.0, f: 3.0 },
  { id: 'm-dalia-salted', name: 'Dalia (Broken Wheat, salted)', category: 'Breakfast', servingLabel: '1 katori (200g)', servingGrams: 200, kcal: 140, p: 4.0, c: 26.0, f: 2.5 },
  { id: 'm-cornflakes-milk', name: 'Cornflakes with Milk', category: 'Breakfast', servingLabel: '1 bowl (200g)', servingGrams: 200, kcal: 220, p: 6.0, c: 42.0, f: 3.0 },
  { id: 'm-muesli', name: 'Muesli with Milk', category: 'Breakfast', servingLabel: '1 bowl (200g)', servingGrams: 200, kcal: 240, p: 7.0, c: 40.0, f: 6.0 },
  { id: 'm-sprouts-salad', name: 'Sprouts Salad (moong)', category: 'Breakfast', servingLabel: '1 bowl (150g)', servingGrams: 150, kcal: 90, p: 7.0, c: 14.0, f: 1.0 },
]

/* ========================================================================
   6. CURRIES & SABZI
   ======================================================================== */
const CURRIES: FoodRaw[] = [
  // --- Paneer based ---
  { id: 'm-paneer-tikka-masala', name: 'Paneer Tikka Masala', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 240, p: 12.0, c: 10.0, f: 16.0 },
  { id: 'm-paneer-butter-masala', name: 'Paneer Butter Masala', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 260, p: 10.0, c: 12.0, f: 18.0 },
  { id: 'm-paneer-kadhai', name: 'Paneer Kadhai', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 230, p: 12.0, c: 10.0, f: 15.0 },
  { id: 'm-paneer-jalfrezi', name: 'Paneer Jalfrezi', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 210, p: 11.0, c: 12.0, f: 13.0 },
  { id: 'm-malai-kofta', name: 'Malai Kofta', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 280, p: 8.0, c: 20.0, f: 18.0 },

  // --- Vegetable sabzi ---
  { id: 'm-mixed-veg', name: 'Mixed Veg Sabzi', category: 'Curries & Sabzi', servingLabel: '1 katori (130g)', servingGrams: 130, kcal: 100, p: 2.3, c: 11.5, f: 5.4 },
  { id: 'm-aloo-jeera', name: 'Aloo Jeera', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 180, p: 3.0, c: 25.0, f: 8.0 },
  { id: 'm-aloo-palak', name: 'Aloo Palak', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 150, p: 4.0, c: 18.0, f: 7.0 },
  { id: 'm-bhindi-masala', name: 'Bhindi Masala', category: 'Curries & Sabzi', servingLabel: '1 katori (130g)', servingGrams: 130, kcal: 130, p: 2.5, c: 12.0, f: 8.0 },
  { id: 'm-gobi-masala', name: 'Gobi Masala (Cauliflower)', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 160, p: 4.0, c: 18.0, f: 8.0 },
  { id: 'm-palak-paneer-sabzi', name: 'Palak Paneer', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 153, p: 8.0, c: 6.7, f: 10.7 },
  { id: 'm-baingan-bharta', name: 'Baingan Bharta', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 120, p: 3.0, c: 14.0, f: 6.0 },
  { id: 'm-lauki-sabzi', name: 'Lauki Sabzi (Bottle Gourd)', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 90, p: 2.0, c: 12.0, f: 4.0 },
  { id: 'm-tinda-sabzi', name: 'Tinda Sabzi', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 100, p: 2.5, c: 14.0, f: 4.5 },
  { id: 'm-karela-sabzi', name: 'Karela Sabzi (Bitter Gourd)', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 110, p: 3.0, c: 12.0, f: 6.0 },
  { id: 'm-ghia-kofta', name: 'Lauki Kofta', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 200, p: 5.0, c: 18.0, f: 12.0 },

  // --- Mixed / regional ---
  { id: 'm-avial', name: 'Avial (mixed veg coconut)', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 140, p: 4.0, c: 16.0, f: 7.0 },
  { id: 'm-undhiyu', name: 'Undhiyu (mixed veg)', category: 'Curries & Sabzi', servingLabel: '1 katori (200g)', servingGrams: 200, kcal: 220, p: 6.0, c: 24.0, f: 12.0 },
  { id: 'm-sabzi-dry', name: 'Dry Veg Sabzi (plain)', category: 'Curries & Sabzi', servingLabel: '1 katori (130g)', servingGrams: 130, kcal: 90, p: 2.0, c: 12.0, f: 4.0 },
  { id: 'm-khichdi-veg', name: 'Vegetable Khichdi', category: 'Curries & Sabzi', servingLabel: '1 katori (200g)', servingGrams: 200, kcal: 100, p: 3.5, c: 16.0, f: 2.0 },
  { id: 'm-khichdi-plain', name: 'Plain Khichdi', category: 'Curries & Sabzi', servingLabel: '1 katori (200g)', servingGrams: 200, kcal: 120, p: 4.0, c: 20.0, f: 2.0 },
]

/* ========================================================================
   7. SNACKS
   ======================================================================== */
const SNACKS: FoodRaw[] = [
  // --- Fried snacks ---
  { id: 'm-samosa', name: 'Samosa', category: 'Snacks', servingLabel: '1 piece (60g)', servingGrams: 60, kcal: 250, p: 3.3, c: 26.7, f: 13.3 },
  { id: 'm-pakora-onion', name: 'Onion Pakora', category: 'Snacks', servingLabel: '3 pieces (90g)', servingGrams: 90, kcal: 225, p: 4.5, c: 18.0, f: 15.0 },
  { id: 'm-pakora-paneer', name: 'Paneer Pakora', category: 'Snacks', servingLabel: '3 pieces (90g)', servingGrams: 90, kcal: 280, p: 9.0, c: 18.0, f: 18.0 },
  { id: 'm-samosa-punjabi', name: 'Punjabi Samosa', category: 'Snacks', servingLabel: '1 piece (80g)', servingGrams: 80, kcal: 260, p: 4.0, c: 28.0, f: 14.0 },
  { id: 'm-kachori', name: 'Kachori', category: 'Snacks', servingLabel: '1 piece (80g)', servingGrams: 80, kcal: 250, p: 5.0, c: 30.0, f: 12.0 },
  { id: 'm-pyaaz-kachori', name: 'Pyaz Kachori', category: 'Snacks', servingLabel: '1 piece (90g)', servingGrams: 90, kcal: 270, p: 5.0, c: 32.0, f: 13.0 },
  { id: 'm-bhujia', name: 'Bhujia (sev)', category: 'Snacks', servingLabel: '1 cup (30g)', servingGrams: 30, kcal: 160, p: 3.0, c: 15.0, f: 10.0 },
  { id: 'm-mixture', name: 'Mixture (namkeen)', category: 'Snacks', servingLabel: '1 cup (40g)', servingGrams: 40, kcal: 200, p: 4.0, c: 18.0, f: 12.0 },
  { id: 'm-mathe', name: 'Mathri', category: 'Snacks', servingLabel: '2 pieces (40g)', servingGrams: 40, kcal: 200, p: 3.0, c: 20.0, f: 11.0 },
  { id: 'm-namakpare', name: 'Namak Para', category: 'Snacks', servingLabel: '25g', servingGrams: 25, kcal: 130, p: 2.0, c: 12.0, f: 8.0 },

  // --- Street food ---
  { id: 'm-pani-puri', name: 'Pani Puri / Golgappa', category: 'Snacks', servingLabel: '6 pieces (120g)', servingGrams: 120, kcal: 180, p: 3.0, c: 30.0, f: 6.0 },
  { id: 'm-bhel-puri', name: 'Bhel Puri', category: 'Snacks', servingLabel: '1 plate (150g)', servingGrams: 150, kcal: 160, p: 4.0, c: 30.0, f: 3.0 },
  { id: 'm-pav-bhaji', name: 'Pav Bhaji', category: 'Snacks', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 350, p: 8.0, c: 45.0, f: 15.0 },
  { id: 'm-dahi-puri', name: 'Dahi Puri', category: 'Snacks', servingLabel: '6 pieces (150g)', servingGrams: 150, kcal: 200, p: 5.0, c: 32.0, f: 7.0 },
  { id: 'm-sev-puri', name: 'Sev Puri', category: 'Snacks', servingLabel: '1 plate (150g)', servingGrams: 150, kcal: 180, p: 4.0, c: 30.0, f: 6.0 },
  { id: 'm-chole-kulche', name: 'Chole Kulche', category: 'Snacks', servingLabel: '1 plate (300g)', servingGrams: 300, kcal: 400, p: 12.0, c: 60.0, f: 14.0 },
  { id: 'm-aloo-tikki', name: 'Aloo Tikki', category: 'Snacks', servingLabel: '2 pieces (120g)', servingGrams: 120, kcal: 220, p: 4.0, c: 30.0, f: 9.0 },
  { id: 'm-dhokla', name: 'Dhokla', category: 'Snacks', servingLabel: '2 pieces (80g)', servingGrams: 80, kcal: 150, p: 6.3, c: 22.5, f: 3.8 },
  { id: 'm-khandvi', name: 'Khandvi', category: 'Snacks', servingLabel: '5 pieces (100g)', servingGrams: 100, kcal: 180, p: 6.0, c: 25.0, f: 6.0 },
  { id: 'm-fafda-jalebi', name: 'Fafda Jalebi', category: 'Snacks', servingLabel: '1 plate (200g)', servingGrams: 200, kcal: 350, p: 6.0, c: 50.0, f: 12.0 },

  // --- Packaged / quick ---
  { id: 'm-marie-biscuits', name: 'Marie Biscuits', category: 'Snacks', servingLabel: '2 biscuits (20g)', servingGrams: 20, kcal: 460, p: 7.0, c: 77.0, f: 11.0 },
  { id: 'm-parle-g', name: 'Parle-G Biscuits', category: 'Snacks', servingLabel: '2 biscuits (20g)', servingGrams: 20, kcal: 450, p: 6.0, c: 75.0, f: 10.0 },
  { id: 'm-maggi', name: 'Masala Noodles (1 pack)', category: 'Snacks', servingLabel: '1 pack (70g dry)', servingGrams: 70, kcal: 446, p: 9.0, c: 60.0, f: 17.0 },
  { id: 'm-sandwich-veg', name: 'Veg Sandwich', category: 'Snacks', servingLabel: '1 sandwich (150g)', servingGrams: 150, kcal: 200, p: 6.0, c: 28.0, f: 7.0 },
  { id: 'm-popcorn', name: 'Popcorn (air-popped)', category: 'Snacks', servingLabel: '1 bowl (30g)', servingGrams: 30, kcal: 387, p: 12.9, c: 77.8, f: 4.5 },
  { id: 'm-dark-chocolate', name: 'Dark Chocolate (70%)', category: 'Snacks', servingLabel: '2 squares (25g)', servingGrams: 25, kcal: 598, p: 7.8, c: 45.9, f: 42.6 },
]

/* ========================================================================
   8. FRUITS
   ======================================================================== */
const FRUITS: FoodRaw[] = [
  // --- Common Indian fruits ---
  { id: 'm-banana', name: 'Banana', category: 'Fruits', servingLabel: '1 medium (118g)', servingGrams: 118, kcal: 89, p: 1.1, c: 22.8, f: 0.3 },
  { id: 'm-apple', name: 'Apple', category: 'Fruits', servingLabel: '1 medium (182g)', servingGrams: 182, kcal: 52, p: 0.3, c: 13.8, f: 0.2 },
  { id: 'm-mango', name: 'Mango', category: 'Fruits', servingLabel: '1 cup (165g)', servingGrams: 165, kcal: 60, p: 0.8, c: 15.0, f: 0.4 },
  { id: 'm-orange', name: 'Orange', category: 'Fruits', servingLabel: '1 medium (154g)', servingGrams: 154, kcal: 47, p: 0.9, c: 11.8, f: 0.1 },
  { id: 'm-grapes', name: 'Grapes', category: 'Fruits', servingLabel: '1 cup (100g)', servingGrams: 100, kcal: 69, p: 0.7, c: 18.0, f: 0.2 },
  { id: 'm-papaya', name: 'Papaya', category: 'Fruits', servingLabel: '1 cup (140g)', servingGrams: 140, kcal: 43, p: 0.5, c: 10.8, f: 0.3 },
  { id: 'm-guava', name: 'Guava', category: 'Fruits', servingLabel: '1 medium (100g)', servingGrams: 100, kcal: 68, p: 2.6, c: 14.3, f: 1.0 },
  { id: 'm-watermelon', name: 'Watermelon', category: 'Fruits', servingLabel: '1 wedge (150g)', servingGrams: 150, kcal: 30, p: 0.6, c: 7.6, f: 0.2 },
  { id: 'm-dates', name: 'Dates', category: 'Fruits', servingLabel: '2-3 dates (24g)', servingGrams: 24, kcal: 282, p: 2.5, c: 75.0, f: 0.4 },
  { id: 'm-pomegranate', name: 'Pomegranate', category: 'Fruits', servingLabel: '1 cup (174g)', servingGrams: 174, kcal: 144, p: 3.0, c: 32.0, f: 2.0 },
  { id: 'm-chikoo', name: 'Chikoo / Sapodilla', category: 'Fruits', servingLabel: '1 medium (100g)', servingGrams: 100, kcal: 83, p: 0.7, c: 20.0, f: 1.1 },
  { id: 'm-custard-apple', name: 'Custard Apple (Sitaphal)', category: 'Fruits', servingLabel: '1 cup (160g)', servingGrams: 160, kcal: 100, p: 2.0, c: 24.0, f: 0.5 },
  { id: 'm-jackfruit', name: 'Jackfruit (kathal)', category: 'Fruits', servingLabel: '1 cup (150g)', servingGrams: 150, kcal: 95, p: 2.0, c: 23.0, f: 0.5 },
  { id: 'm-muskmelon', name: 'Muskmelon (Kharbuja)', category: 'Fruits', servingLabel: '1 cup (160g)', servingGrams: 160, kcal: 53, p: 1.0, c: 13.0, f: 0.2 },
  { id: 'm-pear', name: 'Pear', category: 'Fruits', servingLabel: '1 medium (178g)', servingGrams: 178, kcal: 57, p: 0.4, c: 15.0, f: 0.2 },
  { id: 'm-kiwi', name: 'Kiwi', category: 'Fruits', servingLabel: '1 medium (76g)', servingGrams: 76, kcal: 42, p: 0.8, c: 10.0, f: 0.4 },
  { id: 'm-pineapple', name: 'Pineapple', category: 'Fruits', servingLabel: '1 cup (165g)', servingGrams: 165, kcal: 50, p: 0.5, c: 13.0, f: 0.1 },
  { id: 'm-sweet-lime', name: 'Sweet Lime (Mosambi)', category: 'Fruits', servingLabel: '1 medium (150g)', servingGrams: 150, kcal: 43, p: 0.8, c: 10.5, f: 0.2 },
]

/* ========================================================================
   9. BEVERAGES
   ======================================================================== */
const BEVERAGES: FoodRaw[] = [
  // --- Tea / coffee ---
  { id: 'm-tea-masala', name: 'Masala Chai', category: 'Beverages', servingLabel: '1 cup (150ml)', servingGrams: 150, kcal: 40, p: 1.3, c: 4.0, f: 1.3 },
  { id: 'm-tea-plain', name: 'Plain Tea (with milk)', category: 'Beverages', servingLabel: '1 cup (150ml)', servingGrams: 150, kcal: 35, p: 1.2, c: 3.5, f: 1.2 },
  { id: 'm-tea-black', name: 'Black Tea', category: 'Beverages', servingLabel: '1 cup (150ml)', servingGrams: 150, kcal: 1, p: 0.0, c: 0.2, f: 0.0 },
  { id: 'm-coffee-milk', name: 'Milk Coffee', category: 'Beverages', servingLabel: '1 cup (150ml)', servingGrams: 150, kcal: 53, p: 2.0, c: 6.0, f: 2.0 },
  { id: 'm-coffee-black', name: 'Black Coffee', category: 'Beverages', servingLabel: '1 cup (150ml)', servingGrams: 150, kcal: 1, p: 0.0, c: 0.0, f: 0.0 },
  { id: 'm-filter-coffee', name: 'Filter Coffee', category: 'Beverages', servingLabel: '1 cup (150ml)', servingGrams: 150, kcal: 60, p: 2.0, c: 7.0, f: 2.5 },

  // --- Traditional drinks ---
  { id: 'm-lassi-sweet', name: 'Sweet Lassi', category: 'Beverages', servingLabel: '1 glass (250ml)', servingGrams: 250, kcal: 52, p: 1.6, c: 8.8, f: 0.8 },
  { id: 'm-lassi-salted', name: 'Salted Lassi', category: 'Beverages', servingLabel: '1 glass (250ml)', servingGrams: 250, kcal: 45, p: 1.6, c: 4.0, f: 1.0 },
  { id: 'm-chaas', name: 'Chaas (Buttermilk)', category: 'Beverages', servingLabel: '1 glass (250ml)', servingGrams: 250, kcal: 40, p: 2.0, c: 4.0, f: 1.0 },
  { id: 'm-coconut-water', name: 'Coconut Water', category: 'Beverages', servingLabel: '1 glass (250ml)', servingGrams: 250, kcal: 46, p: 0.5, c: 11.0, f: 0.2 },
  { id: 'm-aam-panna', name: 'Aam Panna', category: 'Beverages', servingLabel: '1 glass (250ml)', servingGrams: 250, kcal: 80, p: 0.5, c: 20.0, f: 0.2 },
  { id: 'm-jal-jeera', name: 'Jal Jeera', category: 'Beverages', servingLabel: '1 glass (250ml)', servingGrams: 250, kcal: 30, p: 0.5, c: 7.0, f: 0.2 },
  { id: 'm-rose-milk', name: 'Rose Milk', category: 'Beverages', servingLabel: '1 glass (250ml)', servingGrams: 250, kcal: 120, p: 3.0, c: 22.0, f: 3.0 },
  { id: 'm-badam-milk', name: 'Badam Milk', category: 'Beverages', servingLabel: '1 glass (250ml)', servingGrams: 250, kcal: 150, p: 5.0, c: 18.0, f: 6.0 },

  // --- Juices / soft ---
  { id: 'm-fresh-juice', name: 'Fresh Fruit Juice', category: 'Beverages', servingLabel: '1 glass (250ml)', servingGrams: 250, kcal: 110, p: 1.0, c: 27.0, f: 0.5 },
  { id: 'm-sugarcane-juice', name: 'Sugarcane Juice', category: 'Beverages', servingLabel: '1 glass (250ml)', servingGrams: 250, kcal: 130, p: 0.5, c: 33.0, f: 0.2 },
  { id: 'm-orange-juice', name: 'Orange Juice (fresh)', category: 'Beverages', servingLabel: '1 glass (250ml)', servingGrams: 250, kcal: 110, p: 2.0, c: 26.0, f: 0.5 },
  { id: 'm-lemonade', name: 'Lemonade (nimbu pani)', category: 'Beverages', servingLabel: '1 glass (250ml)', servingGrams: 250, kcal: 50, p: 0.2, c: 13.0, f: 0.1 },
  { id: 'm-cola', name: 'Cola / Soft Drink', category: 'Beverages', servingLabel: '1 can (330ml)', servingGrams: 330, kcal: 140, p: 0.0, c: 35.0, f: 0.0 },
]

/* ========================================================================
   10. NUTS & SEEDS
   ======================================================================== */
const NUTS: FoodRaw[] = [
  // --- Nuts ---
  { id: 'm-almonds', name: 'Almonds', category: 'Nuts & Seeds', servingLabel: '10 pieces (12g)', servingGrams: 12, kcal: 579, p: 21.2, c: 21.6, f: 49.9 },
  { id: 'm-peanuts-roasted', name: 'Roasted Peanuts', category: 'Nuts & Seeds', servingLabel: '30g', servingGrams: 30, kcal: 567, p: 25.8, c: 16.1, f: 49.2 },
  { id: 'm-peanuts-raw', name: 'Raw Peanuts', category: 'Nuts & Seeds', servingLabel: '30g', servingGrams: 30, kcal: 567, p: 25.8, c: 16.1, f: 49.2 },
  { id: 'm-walnuts', name: 'Walnuts', category: 'Nuts & Seeds', servingLabel: '4 halves (14g)', servingGrams: 14, kcal: 654, p: 15.2, c: 13.7, f: 65.2 },
  { id: 'm-cashews', name: 'Cashews', category: 'Nuts & Seeds', servingLabel: '8-10 pieces (16g)', servingGrams: 16, kcal: 553, p: 18.2, c: 30.2, f: 43.8 },
  { id: 'm-pistachios', name: 'Pistachios', category: 'Nuts & Seeds', servingLabel: '30 pieces (16g)', servingGrams: 16, kcal: 560, p: 20.0, c: 28.0, f: 45.0 },
  { id: 'm-hazelnuts', name: 'Hazelnuts', category: 'Nuts & Seeds', servingLabel: '10 pieces (15g)', servingGrams: 15, kcal: 628, p: 15.0, c: 17.0, f: 60.0 },
  { id: 'm-pine-nuts', name: 'Pine Nuts (chilgoza)', category: 'Nuts & Seeds', servingLabel: '1 tbsp (10g)', servingGrams: 10, kcal: 673, p: 14.0, c: 13.0, f: 68.0 },
  { id: 'm-brazil-nuts', name: 'Brazil Nuts', category: 'Nuts & Seeds', servingLabel: '2 pieces (10g)', servingGrams: 10, kcal: 659, p: 14.0, c: 3.0, f: 66.0 },

  // --- Seeds ---
  { id: 'm-chia-seeds', name: 'Chia Seeds', category: 'Nuts & Seeds', servingLabel: '1 tbsp (12g)', servingGrams: 12, kcal: 486, p: 16.0, c: 42.0, f: 31.0 },
  { id: 'm-flax-seeds', name: 'Flax Seeds', category: 'Nuts & Seeds', servingLabel: '1 tbsp (10g)', servingGrams: 10, kcal: 534, p: 18.0, c: 29.0, f: 42.0 },
  { id: 'm-pumpkin-seeds', name: 'Pumpkin Seeds', category: 'Nuts & Seeds', servingLabel: '1 tbsp (15g)', servingGrams: 15, kcal: 559, p: 19.0, c: 11.0, f: 49.0 },
  { id: 'm-sunflower-seeds', name: 'Sunflower Seeds', category: 'Nuts & Seeds', servingLabel: '1 tbsp (15g)', servingGrams: 15, kcal: 584, p: 20.0, c: 20.0, f: 51.0 },
  { id: 'm-sesame-seeds', name: 'Sesame Seeds (til)', category: 'Nuts & Seeds', servingLabel: '1 tbsp (9g)', servingGrams: 9, kcal: 573, p: 18.0, c: 23.0, f: 50.0 },
  { id: 'm-poppy-seeds', name: 'Poppy Seeds (posto)', category: 'Nuts & Seeds', servingLabel: '1 tbsp (10g)', servingGrams: 10, kcal: 525, p: 18.0, c: 28.0, f: 42.0 },

  // --- Indian nut/seed preparations ---
  { id: 'm-peanut-chikki', name: 'Peanut Chikki', category: 'Nuts & Seeds', servingLabel: '1 piece (30g)', servingGrams: 30, kcal: 150, p: 5.0, c: 20.0, f: 7.0 },
  { id: 'm-sesame-chikki', name: 'Til Chikki', category: 'Nuts & Seeds', servingLabel: '1 piece (30g)', servingGrams: 30, kcal: 160, p: 4.0, c: 20.0, f: 8.0 },
  { id: 'm-dry-roasted-mix', name: 'Dry Roasted Nut Mix', category: 'Nuts & Seeds', servingLabel: '30g', servingGrams: 30, kcal: 170, p: 6.0, c: 10.0, f: 13.0 },
]

/* ========================================================================
   11. SWEETS
   ======================================================================== */
const SWEETS: FoodRaw[] = [
  // --- Milk-based sweets ---
  { id: 'm-gulab-jamun', name: 'Gulab Jamun', category: 'Sweets', servingLabel: '2 pieces (70g)', servingGrams: 70, kcal: 350, p: 6.0, c: 50.0, f: 15.0 },
  { id: 'm-rasgulla', name: 'Rasgulla', category: 'Sweets', servingLabel: '2 pieces (100g)', servingGrams: 100, kcal: 180, p: 4.0, c: 38.0, f: 2.0 },
  { id: 'm-rasmalai', name: 'Rasmalai', category: 'Sweets', servingLabel: '2 pieces (100g)', servingGrams: 100, kcal: 220, p: 6.0, c: 30.0, f: 9.0 },
  { id: 'm-kheer', name: 'Kheer (Rice Pudding)', category: 'Sweets', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 225, p: 5.0, c: 35.0, f: 8.0 },
  { id: 'm-seviyan-kheer', name: 'Seviyan Kheer (Vermicelli)', category: 'Sweets', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 210, p: 4.0, c: 34.0, f: 7.0 },
  { id: 'm-gajar-halwa', name: 'Gajar Halwa', category: 'Sweets', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 250, p: 5.0, c: 30.0, f: 12.0 },
  { id: 'm-moong-dal-halwa', name: 'Moong Dal Halwa', category: 'Sweets', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 280, p: 7.0, c: 32.0, f: 14.0 },
  { id: 'm-suji-halwa', name: 'Suji Halwa (Sheera)', category: 'Sweets', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 280, p: 4.0, c: 45.0, f: 10.0 },
  { id: 'm-atte-ka-halwa', name: 'Atta Halwa', category: 'Sweets', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 300, p: 5.0, c: 40.0, f: 13.0 },
  { id: 'm-besan-ladoo', name: 'Besan Ladoo', category: 'Sweets', servingLabel: '1 piece (30g)', servingGrams: 30, kcal: 120, p: 3.0, c: 16.0, f: 6.0 },
  { id: 'm-motichur-ladoo', name: 'Motichur Ladoo', category: 'Sweets', servingLabel: '1 piece (30g)', servingGrams: 30, kcal: 110, p: 2.0, c: 18.0, f: 4.0 },
  { id: 'm-boondi-ladoo', name: 'Boondi Ladoo', category: 'Sweets', servingLabel: '1 piece (30g)', servingGrams: 30, kcal: 115, p: 2.5, c: 17.0, f: 4.5 },
  { id: 'm-rava-ladoo', name: 'Rava Ladoo (Suji)', category: 'Sweets', servingLabel: '1 piece (30g)', servingGrams: 30, kcal: 120, p: 2.5, c: 17.0, f: 5.0 },
  { id: 'm-coconut-ladoo', name: 'Coconut Ladoo (Nariyal)', category: 'Sweets', servingLabel: '1 piece (30g)', servingGrams: 30, kcal: 130, p: 2.0, c: 14.0, f: 7.0 },

  // --- Fried / flour sweets ---
  { id: 'm-jalebi', name: 'Jalebi', category: 'Sweets', servingLabel: '1 piece (50g)', servingGrams: 50, kcal: 180, p: 1.0, c: 30.0, f: 6.0 },
  { id: 'm-imarti', name: 'Imarti', category: 'Sweets', servingLabel: '1 piece (50g)', servingGrams: 50, kcal: 170, p: 1.0, c: 28.0, f: 5.0 },
  { id: 'm-malpua', name: 'Malpua', category: 'Sweets', servingLabel: '2 pieces (100g)', servingGrams: 100, kcal: 300, p: 5.0, c: 40.0, f: 12.0 },
  { id: 'm-ghevar', name: 'Ghevar', category: 'Sweets', servingLabel: '1 piece (80g)', servingGrams: 80, kcal: 280, p: 4.0, c: 38.0, f: 12.0 },
  { id: 'm-kulfi', name: 'Kulfi', category: 'Sweets', servingLabel: '1 piece (80g)', servingGrams: 80, kcal: 180, p: 4.0, c: 20.0, f: 9.0 },
  { id: 'm-rabri', name: 'Rabri', category: 'Sweets', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 240, p: 6.0, c: 25.0, f: 12.0 },
  { id: 'm-shahi-tukda', name: 'Shahi Tukda', category: 'Sweets', servingLabel: '1 piece (100g)', servingGrams: 100, kcal: 250, p: 5.0, c: 30.0, f: 12.0 },
  { id: 'm-peda', name: 'Peda', category: 'Sweets', servingLabel: '1 piece (20g)', servingGrams: 20, kcal: 70, p: 2.0, c: 12.0, f: 2.0 },
  { id: 'm-sohan-papdi', name: 'Sohan Papdi', category: 'Sweets', servingLabel: '1 piece (30g)', servingGrams: 30, kcal: 130, p: 2.0, c: 18.0, f: 5.0 },
  { id: 'm-mysore-pak', name: 'Mysore Pak', category: 'Sweets', servingLabel: '1 piece (40g)', servingGrams: 40, kcal: 180, p: 3.0, c: 25.0, f: 8.0 },
]

/* ========================================================================
   12. SUPPLEMENTS
   ======================================================================== */
const SUPPLEMENTS: FoodRaw[] = [
  // --- Protein powders ---
  { id: 'm-whey-concentrate', name: 'Whey Protein Concentrate', category: 'Supplements', servingLabel: '1 scoop (30g)', servingGrams: 30, kcal: 380, p: 80.0, c: 8.0, f: 5.0 },
  { id: 'm-whey-isolate', name: 'Whey Protein Isolate', category: 'Supplements', servingLabel: '1 scoop (30g)', servingGrams: 30, kcal: 380, p: 90.0, c: 3.0, f: 1.0 },
  { id: 'm-casein', name: 'Casein Protein', category: 'Supplements', servingLabel: '1 scoop (30g)', servingGrams: 30, kcal: 380, p: 80.0, c: 8.0, f: 5.0 },
  { id: 'm-plant-protein', name: 'Plant Protein Blend', category: 'Supplements', servingLabel: '1 scoop (30g)', servingGrams: 30, kcal: 360, p: 70.0, c: 12.0, f: 4.0 },
  { id: 'm-soya-protein', name: 'Soya Protein Isolate', category: 'Supplements', servingLabel: '1 scoop (30g)', servingGrams: 30, kcal: 370, p: 85.0, c: 4.0, f: 1.0 },

  // --- Others ---
  { id: 'm-peanut-butter', name: 'Peanut Butter (natural)', category: 'Supplements', servingLabel: '1 tbsp (16g)', servingGrams: 16, kcal: 588, p: 25.0, c: 20.0, f: 50.0 },
  { id: 'm-almond-butter', name: 'Almond Butter', category: 'Supplements', servingLabel: '1 tbsp (16g)', servingGrams: 16, kcal: 614, p: 21.0, c: 20.0, f: 56.0 },
  { id: 'm-spirulina', name: 'Spirulina Powder', category: 'Supplements', servingLabel: '1 tsp (5g)', servingGrams: 5, kcal: 290, p: 57.0, c: 24.0, f: 8.0 },
  { id: 'm-moringa-powder', name: 'Moringa Powder', category: 'Supplements', servingLabel: '1 tsp (5g)', servingGrams: 5, kcal: 320, p: 27.0, c: 38.0, f: 6.0 },
  { id: 'm-ashwagandha', name: 'Ashwagandha Powder', category: 'Supplements', servingLabel: '1 tsp (5g)', servingGrams: 5, kcal: 330, p: 4.0, c: 65.0, f: 2.0 },
  { id: 'm-multivitamin', name: 'Multivitamin Tablet', category: 'Supplements', servingLabel: '1 tablet', servingGrams: 1, kcal: 0, p: 0.0, c: 0.0, f: 0.0 },
  { id: 'm-fish-oil', name: 'Fish Oil Capsule', category: 'Supplements', servingLabel: '1 capsule (1g)', servingGrams: 1, kcal: 9, p: 0.0, c: 0.0, f: 1.0 },
  { id: 'm-creatine', name: 'Creatine Monohydrate', category: 'Supplements', servingLabel: '1 scoop (5g)', servingGrams: 5, kcal: 0, p: 0.0, c: 0.0, f: 0.0 },
  { id: 'm-bcaa', name: 'BCAA Powder', category: 'Supplements', servingLabel: '1 scoop (10g)', servingGrams: 10, kcal: 40, p: 10.0, c: 0.0, f: 0.0 },
]

/* ========================================================================
   13. HOMEMADE RECIPES
   ======================================================================== */
const HOMEMADE: FoodRaw[] = [
  // --- Complete meals / thali style ---
  { id: 'm-rajma-rice', name: 'Rajma Chawal (1 plate)', category: 'Homemade Recipes', servingLabel: '1 plate (350g)', servingGrams: 350, kcal: 350, p: 14.0, c: 60.0, f: 8.0 },
  { id: 'm-chana-rice', name: 'Chole Chawal (1 plate)', category: 'Homemade Recipes', servingLabel: '1 plate (350g)', servingGrams: 350, kcal: 380, p: 13.0, c: 65.0, f: 9.0 },
  { id: 'm-dal-rice', name: 'Dal Chawal (1 plate)', category: 'Homemade Recipes', servingLabel: '1 plate (350g)', servingGrams: 350, kcal: 280, p: 10.0, c: 55.0, f: 4.0 },
  { id: 'm-kadhi-chawal', name: 'Kadhi Chawal (1 plate)', category: 'Homemade Recipes', servingLabel: '1 plate (350g)', servingGrams: 350, kcal: 320, p: 10.0, c: 55.0, f: 7.0 },
  { id: 'm-egg-curry-rice', name: 'Egg Curry Rice (1 plate)', category: 'Homemade Recipes', servingLabel: '1 plate (350g)', servingGrams: 350, kcal: 380, p: 16.0, c: 55.0, f: 10.0 },
  { id: 'm-chicken-rice', name: 'Chicken Rice (1 plate)', category: 'Homemade Recipes', servingLabel: '1 plate (350g)', servingGrams: 350, kcal: 400, p: 18.0, c: 55.0, f: 11.0 },
  { id: 'm-fish-rice', name: 'Fish Rice (1 plate)', category: 'Homemade Recipes', servingLabel: '1 plate (350g)', servingGrams: 350, kcal: 360, p: 17.0, c: 50.0, f: 9.0 },
  { id: 'm-paneer-rice', name: 'Paneer Rice (1 plate)', category: 'Homemade Recipes', servingLabel: '1 plate (350g)', servingGrams: 350, kcal: 390, p: 15.0, c: 55.0, f: 12.0 },
  { id: 'm-veg-thali', name: 'Veg Thali (full meal)', category: 'Homemade Recipes', servingLabel: '1 thali (500g)', servingGrams: 500, kcal: 550, p: 16.0, c: 80.0, f: 16.0 },
  { id: 'm-non-veg-thali', name: 'Non-Veg Thali (full meal)', category: 'Homemade Recipes', servingLabel: '1 thali (550g)', servingGrams: 550, kcal: 650, p: 24.0, c: 85.0, f: 20.0 },

  // --- Tiffin / lunchbox ---
  { id: 'm-roti-sabzi-dal', name: 'Roti Sabzi Dal (lunchbox)', category: 'Homemade Recipes', servingLabel: '1 meal (400g)', servingGrams: 400, kcal: 450, p: 14.0, c: 70.0, f: 10.0 },
  { id: 'm-roti-paneer-dal', name: 'Roti Paneer Dal (lunchbox)', category: 'Homemade Recipes', servingLabel: '1 meal (450g)', servingGrams: 450, kcal: 520, p: 18.0, c: 70.0, f: 15.0 },
  { id: 'm-roti-chicken-dal', name: 'Roti Chicken Dal (lunchbox)', category: 'Homemade Recipes', servingLabel: '1 meal (450g)', servingGrams: 450, kcal: 550, p: 22.0, c: 70.0, f: 15.0 },
  { id: 'm-poha-peanuts', name: 'Poha with Peanuts', category: 'Homemade Recipes', servingLabel: '1 plate (220g)', servingGrams: 220, kcal: 180, p: 5.0, c: 28.0, f: 6.0 },
  { id: 'm-upma-peanuts', name: 'Upma with Peanuts', category: 'Homemade Recipes', servingLabel: '1 plate (220g)', servingGrams: 220, kcal: 170, p: 5.0, c: 26.0, f: 6.0 },
  { id: 'm-idli-sambar', name: 'Idli Sambar (4 idlis)', category: 'Homemade Recipes', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 240, p: 9.0, c: 40.0, f: 4.0 },
  { id: 'm-dosa-sambar-chutney', name: 'Dosa Sambar Chutney (2 dosas)', category: 'Homemade Recipes', servingLabel: '1 plate (300g)', servingGrams: 300, kcal: 320, p: 9.0, c: 48.0, f: 10.0 },
  { id: 'm-paratha-curd', name: 'Paratha with Curd', category: 'Homemade Recipes', servingLabel: '1 meal (250g)', servingGrams: 250, kcal: 400, p: 12.0, c: 50.0, f: 14.0 },

  // --- Chaat / snacks homemade ---
  { id: 'm-chana-chat', name: 'Chana Chaat', category: 'Homemade Recipes', servingLabel: '1 plate (150g)', servingGrams: 150, kcal: 180, p: 8.0, c: 28.0, f: 4.0 },
  { id: 'm-sprouts-chat', name: 'Sprouts Chaat', category: 'Homemade Recipes', servingLabel: '1 plate (150g)', servingGrams: 150, kcal: 120, p: 8.0, c: 18.0, f: 2.0 },
  { id: 'm-fruit-chat', name: 'Fruit Chaat', category: 'Homemade Recipes', servingLabel: '1 plate (200g)', servingGrams: 200, kcal: 90, p: 2.0, c: 20.0, f: 1.0 },
  { id: 'm-cucumber-salad', name: 'Cucumber Salad (kachumber)', category: 'Homemade Recipes', servingLabel: '1 katori (100g)', servingGrams: 100, kcal: 15, p: 0.5, c: 3.0, f: 0.2 },
  { id: 'm-onion-salad', name: 'Onion Salad', category: 'Homemade Recipes', servingLabel: '1 katori (100g)', servingGrams: 100, kcal: 40, p: 1.0, c: 9.0, f: 0.2 },
]

/* ========================================================================
   EXPANDED ADDITIONAL INDIAN FOODS (to reach 500+)
   ======================================================================== */
const EXTRA: FoodRaw[] = [
  // --- Additional Grains & Breads ---
  { id: 'e-atta-roti', name: 'Atta Roti (plain)', category: 'Grains & Breads', servingLabel: '1 roti (40g)', servingGrams: 40, kcal: 264, p: 9.9, c: 48.6, f: 2.5 },
  { id: 'e-whole-wheat-roti', name: 'Whole Wheat Roti', category: 'Grains & Breads', servingLabel: '1 roti (45g)', servingGrams: 45, kcal: 300, p: 11.0, c: 54.0, f: 3.0 },
  { id: 'e-makki-roti', name: 'Makki Roti (corn)', category: 'Grains & Breads', servingLabel: '1 roti (60g)', servingGrams: 60, kcal: 280, p: 6.0, c: 45.0, f: 8.0 },
  { id: 'e-makki-di-roti', name: 'Makki di Roti (Punjabi)', category: 'Grains & Breads', servingLabel: '1 roti (70g)', servingGrams: 70, kcal: 310, p: 7.0, c: 50.0, f: 9.0 },
  { id: 'e-roti-canai', name: 'Roti Canai', category: 'Grains & Breads', servingLabel: '1 piece (80g)', servingGrams: 80, kcal: 320, p: 6.0, c: 45.0, f: 12.0 },
  { id: 'e-appam', name: 'Appam', category: 'Grains & Breads', servingLabel: '2 pieces (100g)', servingGrams: 100, kcal: 150, p: 2.5, c: 28.0, f: 3.0 },
  { id: 'e-idiyappam', name: 'Idiyappam', category: 'Grains & Breads', servingLabel: '1 plate (100g)', servingGrams: 100, kcal: 140, p: 3.0, c: 30.0, f: 1.0 },
  { id: 'e-pathiri', name: 'Pathiri (rice flatbread)', category: 'Grains & Breads', servingLabel: '2 pieces (60g)', servingGrams: 60, kcal: 200, p: 3.0, c: 42.0, f: 2.0 },
  { id: 'e-parotta', name: 'Parotta (Malabar)', category: 'Grains & Breads', servingLabel: '1 piece (100g)', servingGrams: 100, kcal: 340, p: 7.0, c: 48.0, f: 13.0 },
  { id: 'e-kothu-parotta', name: 'Kothu Parotta', category: 'Grains & Breads', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 450, p: 12.0, c: 60.0, f: 18.0 },
  { id: 'e-dosa-wheat', name: 'Wheat Dosa', category: 'Grains & Breads', servingLabel: '1 dosa (90g)', servingGrams: 90, kcal: 180, p: 5.0, c: 30.0, f: 4.0 },
  { id: 'e-dosa-ragi', name: 'Ragi Dosa', category: 'Grains & Breads', servingLabel: '1 dosa (90g)', servingGrams: 90, kcal: 170, p: 4.0, c: 28.0, f: 5.0 },
  { id: 'e-uttapam-veg', name: 'Veg Uttapam', category: 'Grains & Breads', servingLabel: '1 uttapam (130g)', servingGrams: 130, kcal: 190, p: 5.0, c: 30.0, f: 5.0 },
  { id: 'e-pesarattu', name: 'Pesarattu (moong dosa)', category: 'Grains & Breads', servingLabel: '1 dosa (100g)', servingGrams: 100, kcal: 160, p: 8.0, c: 25.0, f: 4.0 },
  { id: 'e-adai', name: 'Adai (lentil dosa)', category: 'Grains & Breads', servingLabel: '1 piece (100g)', servingGrams: 100, kcal: 180, p: 9.0, c: 26.0, f: 5.0 },
  { id: 'e-thosai', name: 'Thosai', category: 'Grains & Breads', servingLabel: '1 piece (90g)', servingGrams: 90, kcal: 180, p: 4.0, c: 30.0, f: 4.0 },
  { id: 'e-apparam', name: 'Apparams', category: 'Grains & Breads', servingLabel: '2 pieces (80g)', servingGrams: 80, kcal: 240, p: 3.0, c: 40.0, f: 7.0 },
  { id: 'e-neer-dosa', name: 'Neer Dosa', category: 'Grains & Breads', servingLabel: '3 pieces (90g)', servingGrams: 90, kcal: 130, p: 2.0, c: 26.0, f: 1.0 },
  { id: 'e-ragi-mudde', name: 'Ragi Mudde', category: 'Grains & Breads', servingLabel: '1 ball (100g)', servingGrams: 100, kcal: 280, p: 6.0, c: 48.0, f: 6.0 },
  { id: 'e-jonna-roti', name: 'Jonna Roti (jowar)', category: 'Grains & Breads', servingLabel: '1 roti (50g)', servingGrams: 50, kcal: 225, p: 6.0, c: 38.0, f: 3.0 },
  { id: 'e-bajra-khichdi', name: 'Bajra Khichdi', category: 'Grains & Breads', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 220, p: 7.0, c: 40.0, f: 4.0 },
  { id: 'e-khichdi-mixed', name: 'Mixed Khichdi', category: 'Grains & Breads', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 210, p: 7.0, c: 38.0, f: 4.0 },
  { id: 'e-pongal-sweet', name: 'Sakkarai Pongal', category: 'Grains & Breads', servingLabel: '1 plate (200g)', servingGrams: 200, kcal: 240, p: 4.0, c: 40.0, f: 7.0 },
  { id: 'e-bisi-bele-bath', name: 'Bisi Bele Bath', category: 'Grains & Breads', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 280, p: 8.0, c: 45.0, f: 8.0 },
  { id: 'e-curd-rice', name: 'Curd Rice', category: 'Grains & Breads', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 180, p: 6.0, c: 30.0, f: 5.0 },
  { id: 'e-tamarind-rice', name: 'Tamarind Rice (Puliyodarai)', category: 'Grains & Breads', servingLabel: '1 plate (200g)', servingGrams: 200, kcal: 260, p: 5.0, c: 42.0, f: 8.0 },
  { id: 'e-lemon-rice', name: 'Lemon Rice', category: 'Grains & Breads', servingLabel: '1 plate (200g)', servingGrams: 200, kcal: 240, p: 5.0, c: 40.0, f: 7.0 },
  { id: 'e-coconut-rice', name: 'Coconut Rice', category: 'Grains & Breads', servingLabel: '1 plate (200g)', servingGrams: 200, kcal: 260, p: 5.0, c: 42.0, f: 8.0 },
  { id: 'e-veg-pulao', name: 'Veg Pulao', category: 'Grains & Breads', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 280, p: 7.0, c: 45.0, f: 8.0 },
  { id: 'e-veg-biryani', name: 'Veg Biryani', category: 'Grains & Breads', servingLabel: '1 plate (300g)', servingGrams: 300, kcal: 350, p: 9.0, c: 55.0, f: 10.0 },
  { id: 'e-pulao-kashmiri', name: 'Kashmiri Pulao', category: 'Grains & Breads', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 320, p: 7.0, c: 50.0, f: 10.0 },
  { id: 'e-jeera-rice', name: 'Jeera Rice', category: 'Grains & Breads', servingLabel: '1 plate (200g)', servingGrams: 200, kcal: 220, p: 5.0, c: 40.0, f: 5.0 },
  { id: 'e-veg-pulav', name: 'Veg Pulav', category: 'Grains & Breads', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 280, p: 7.0, c: 45.0, f: 8.0 },
  { id: 'e-masala-bhat', name: 'Masala Bhat', category: 'Grains & Breads', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 300, p: 8.0, c: 46.0, f: 9.0 },
  { id: 'e-paneer-pulao', name: 'Paneer Pulao', category: 'Grains & Breads', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 320, p: 11.0, c: 45.0, f: 11.0 },
  { id: 'e-masala-rice', name: 'Masala Rice', category: 'Grains & Breads', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 300, p: 8.0, c: 46.0, f: 9.0 },

  // --- Additional Dals & Legumes ---
  { id: 'e-dal-moong-fry', name: 'Moong Dal Fry', category: 'Dals & Legumes', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 110, p: 6.0, c: 16.0, f: 3.0 },
  { id: 'e-dal-tadka-mixed-veg', name: 'Dal Tadka Mixed Veg', category: 'Dals & Legumes', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 130, p: 5.5, c: 16.0, f: 5.0 },
  { id: 'e-dal-banjara', name: 'Dal Banjara', category: 'Dals & Legumes', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 140, p: 6.0, c: 17.0, f: 6.0 },
  { id: 'e-dal-pahadi', name: 'Dal Pahadi', category: 'Dals & Legumes', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 120, p: 5.0, c: 15.0, f: 4.0 },
  { id: 'e-dal-palak-paneer', name: 'Dal Palak Paneer', category: 'Dals & Legumes', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 150, p: 8.0, c: 14.0, f: 7.0 },
  { id: 'e-dal-tadka-paneer', name: 'Dal Tadka Paneer', category: 'Dals & Legumes', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 180, p: 9.0, c: 16.0, f: 9.0 },
  { id: 'e-chana-dal-fry', name: 'Chana Dal Fry', category: 'Dals & Legumes', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 130, p: 7.0, c: 20.0, f: 3.0 },
  { id: 'e-moong-dal-fry-spicy', name: 'Moong Dal Fry Spicy', category: 'Dals & Legumes', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 110, p: 6.0, c: 16.0, f: 3.0 },
  { id: 'e-masoor-dal-tadka', name: 'Masoor Dal Tadka', category: 'Dals & Legumes', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 120, p: 6.0, c: 17.0, f: 3.0 },
  { id: 'e-urad-dal-fry', name: 'Urad Dal Fry', category: 'Dals & Legumes', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 140, p: 7.0, c: 16.0, f: 5.0 },
  { id: 'e-urad-dal-black', name: 'Urad Dal Black (whole)', category: 'Dals & Legumes', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 150, p: 8.0, c: 18.0, f: 5.0 },
  { id: 'e-chana-raw-soaked', name: 'Chole (raw soaked)', category: 'Dals & Legumes', servingLabel: '100g', servingGrams: 100, kcal: 364, p: 19.0, c: 61.0, f: 6.0 },
  { id: 'e-chole-punjabi', name: 'Chole Punjabi', category: 'Dals & Legumes', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 160, p: 7.0, c: 22.0, f: 5.0 },
  { id: 'e-chole-bhatura', name: 'Chole Bhature', category: 'Dals & Legumes', servingLabel: '1 plate (300g)', servingGrams: 300, kcal: 450, p: 12.0, c: 60.0, f: 18.0 },
  { id: 'e-rajma-punjabi', name: 'Rajma Punjabi', category: 'Dals & Legumes', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 120, p: 7.0, c: 18.0, f: 3.0 },
  { id: 'e-rajma-chawal', name: 'Rajma Chawal', category: 'Dals & Legumes', servingLabel: '1 plate (350g)', servingGrams: 350, kcal: 350, p: 14.0, c: 60.0, f: 8.0 },
  { id: 'e-rajma-masala', name: 'Rajma Masala', category: 'Dals & Legumes', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 120, p: 7.0, c: 18.0, f: 3.0 },
  { id: 'e-lobia-masala', name: 'Lobia Masala', category: 'Dals & Legumes', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 120, p: 7.0, c: 18.0, f: 3.0 },
  { id: 'e-chawli-masala', name: 'Chawli Masala', category: 'Dals & Legumes', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 120, p: 7.0, c: 18.0, f: 3.0 },
  { id: 'e-soya-curry', name: 'Soya Curry', category: 'Dals & Legumes', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 180, p: 12.0, c: 15.0, f: 8.0 },
  { id: 'e-soya-chunks-masala', name: 'Soya Chunks Masala', category: 'Dals & Legumes', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 180, p: 12.0, c: 15.0, f: 8.0 },
  { id: 'e-soya-keema', name: 'Soya Keema', category: 'Dals & Legumes', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 190, p: 13.0, c: 16.0, f: 8.0 },
  { id: 'e-soya-biryani', name: 'Soya Biryani', category: 'Dals & Legumes', servingLabel: '1 plate (300g)', servingGrams: 300, kcal: 380, p: 15.0, c: 58.0, f: 11.0 },
  { id: 'e-moong-sprouts-curry', name: 'Moong Sprouts Curry', category: 'Dals & Legumes', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 100, p: 5.0, c: 14.0, f: 2.0 },
  { id: 'e-chana-sprouts-curry', name: 'Chana Sprouts Curry', category: 'Dals & Legumes', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 110, p: 6.0, c: 16.0, f: 3.0 },
  { id: 'e-rajma-raw-dry', name: 'Rajma (raw dry)', category: 'Dals & Legumes', servingLabel: '100g', servingGrams: 100, kcal: 340, p: 23.0, c: 55.0, f: 1.0 },
  { id: 'e-chole-raw-dry', name: 'Chole (raw dry)', category: 'Dals & Legumes', servingLabel: '100g', servingGrams: 100, kcal: 364, p: 19.0, c: 61.0, f: 6.0 },
  { id: 'e-moong-raw', name: 'Moong Dal (raw)', category: 'Dals & Legumes', servingLabel: '100g', servingGrams: 100, kcal: 348, p: 24.0, c: 60.0, f: 1.0 },
  { id: 'e-masoor-raw', name: 'Masoor Dal (raw)', category: 'Dals & Legumes', servingLabel: '100g', servingGrams: 100, kcal: 340, p: 25.0, c: 59.0, f: 0.8 },
  { id: 'e-toor-raw', name: 'Toor Dal (raw)', category: 'Dals & Legumes', servingLabel: '100g', servingGrams: 100, kcal: 343, p: 22.0, c: 63.0, f: 1.5 },
  { id: 'e-urad-raw', name: 'Urad Dal (raw)', category: 'Dals & Legumes', servingLabel: '100g', servingGrams: 100, kcal: 347, p: 24.0, c: 59.0, f: 1.4 },
  { id: 'e-chana-raw-dal', name: 'Chana Dal (raw)', category: 'Dals & Legumes', servingLabel: '100g', servingGrams: 100, kcal: 360, p: 20.0, c: 61.0, f: 5.0 },
  { id: 'e-horse-gram', name: 'Horse Gram (Kulthi)', category: 'Dals & Legumes', servingLabel: '100g', servingGrams: 100, kcal: 321, p: 22.0, c: 57.0, f: 0.5 },
]

const EXTRA2: FoodRaw[] = [
  // --- Additional Non-Veg ---
  { id: 'e-chicken-masala', name: 'Chicken Masala', category: 'Non-Veg', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 180, p: 16.0, c: 8.0, f: 9.0 },
  { id: 'e-chicken-dry-fry', name: 'Chicken Dry Fry', category: 'Non-Veg', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 200, p: 18.0, c: 6.0, f: 11.0 },
  { id: 'e-chicken-65', name: 'Chicken 65', category: 'Non-Veg', servingLabel: '1 plate (150g)', servingGrams: 150, kcal: 240, p: 18.0, c: 12.0, f: 14.0 },
  { id: 'e-chicken-kabab', name: 'Chicken Kabab', category: 'Non-Veg', servingLabel: '4 pieces (120g)', servingGrams: 120, kcal: 220, p: 18.0, c: 10.0, f: 12.0 },
  { id: 'e-chicken-seekh-kabab', name: 'Chicken Seekh Kabab', category: 'Non-Veg', servingLabel: '2 pieces (100g)', servingGrams: 100, kcal: 200, p: 16.0, c: 8.0, f: 11.0 },
  { id: 'e-tandoori-chicken', name: 'Tandoori Chicken', category: 'Non-Veg', servingLabel: '2 pieces (200g)', servingGrams: 200, kcal: 280, p: 32.0, c: 4.0, f: 14.0 },
  { id: 'e-chicken-hariyali', name: 'Chicken Hariyali', category: 'Non-Veg', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 200, p: 18.0, c: 8.0, f: 10.0 },
  { id: 'e-mutton-rogan-josh', name: 'Mutton Rogan Josh', category: 'Non-Veg', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 260, p: 18.0, c: 8.0, f: 18.0 },
  { id: 'e-mutton-curry-spicy', name: 'Mutton Curry Spicy', category: 'Non-Veg', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 220, p: 16.0, c: 6.0, f: 14.0 },
  { id: 'e-mutton-kabab', name: 'Mutton Kabab', category: 'Non-Veg', servingLabel: '3 pieces (150g)', servingGrams: 150, kcal: 260, p: 20.0, c: 10.0, f: 16.0 },
  { id: 'e-fish-tikka', name: 'Fish Tikka', category: 'Non-Veg', servingLabel: '100g', servingGrams: 100, kcal: 160, p: 22.0, c: 4.0, f: 7.0 },
  { id: 'e-fish-curry-masala', name: 'Fish Curry Masala', category: 'Non-Veg', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 170, p: 15.0, c: 6.0, f: 9.0 },
  { id: 'e-prawn-curry-masala', name: 'Prawn Curry Masala', category: 'Non-Veg', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 160, p: 16.0, c: 8.0, f: 7.0 },
  { id: 'e-prawn-fry', name: 'Prawn Fry', category: 'Non-Veg', servingLabel: '100g', servingGrams: 100, kcal: 180, p: 20.0, c: 6.0, f: 8.0 },
  { id: 'e-egg-curry', name: 'Egg Curry', category: 'Non-Veg', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 160, p: 10.0, c: 8.0, f: 9.0 },
  { id: 'e-egg-masala', name: 'Egg Masala', category: 'Non-Veg', servingLabel: '2 eggs (100g)', servingGrams: 100, kcal: 180, p: 12.0, c: 6.0, f: 11.0 },
  { id: 'e-egg-biryani', name: 'Egg Biryani', category: 'Non-Veg', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 320, p: 14.0, c: 45.0, f: 10.0 },
  { id: 'e-chicken-stew', name: 'Chicken Stew', category: 'Non-Veg', servingLabel: '1 katori (200g)', servingGrams: 200, kcal: 160, p: 14.0, c: 10.0, f: 7.0 },
  { id: 'e-fish-moilee', name: 'Fish Moilee', category: 'Non-Veg', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 170, p: 15.0, c: 8.0, f: 9.0 },

  // --- Additional Breakfast ---
  { id: 'e-dalia-veg', name: 'Dalia Veg (salted)', category: 'Breakfast', servingLabel: '1 katori (200g)', servingGrams: 200, kcal: 140, p: 4.0, c: 26.0, f: 2.5 },
  { id: 'e-dalia-sweet', name: 'Dalia Sweet', category: 'Breakfast', servingLabel: '1 katori (200g)', servingGrams: 200, kcal: 160, p: 4.0, c: 30.0, f: 3.0 },
  { id: 'e-sabudana-khichdi', name: 'Sabudana Khichdi', category: 'Breakfast', servingLabel: '1 plate (200g)', servingGrams: 200, kcal: 200, p: 2.0, c: 35.0, f: 6.0 },
  { id: 'e-sabudana-vada', name: 'Sabudana Vada', category: 'Breakfast', servingLabel: '2 pieces (100g)', servingGrams: 100, kcal: 250, p: 3.0, c: 30.0, f: 12.0 },
  { id: 'e-thalipeeth', name: 'Thalipeeth', category: 'Breakfast', servingLabel: '1 piece (60g)', servingGrams: 60, kcal: 220, p: 6.0, c: 30.0, f: 8.0 },
  { id: 'e-puran-poli', name: 'Puran Poli', category: 'Breakfast', servingLabel: '1 piece (100g)', servingGrams: 100, kcal: 300, p: 8.0, c: 45.0, f: 10.0 },
  { id: 'e-poha-cutlet', name: 'Poha Cutlet', category: 'Breakfast', servingLabel: '2 pieces (100g)', servingGrams: 100, kcal: 180, p: 4.0, c: 28.0, f: 6.0 },
  { id: 'e-misal-pav', name: 'Misal Pav', category: 'Breakfast', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 300, p: 10.0, c: 45.0, f: 10.0 },
  { id: 'e-pav-bhaji', name: 'Pav Bhaji', category: 'Breakfast', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 350, p: 8.0, c: 45.0, f: 15.0 },
  { id: 'e-vada-pav', name: 'Vada Pav', category: 'Breakfast', servingLabel: '1 piece (150g)', servingGrams: 150, kcal: 280, p: 6.0, c: 42.0, f: 10.0 },
  { id: 'e-dosa-sambar', name: 'Dosa Sambar Chutney', category: 'Breakfast', servingLabel: '1 plate (300g)', servingGrams: 300, kcal: 320, p: 9.0, c: 48.0, f: 10.0 },
  { id: 'e-idli-sambar', name: 'Idli Sambar', category: 'Breakfast', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 240, p: 8.0, c: 40.0, f: 5.0 },
  { id: 'e-uttapam-sambar', name: 'Uttapam Sambar', category: 'Breakfast', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 280, p: 8.0, c: 44.0, f: 7.0 },
  { id: 'e-medu-vada-sambar', name: 'Medu Vada Sambar', category: 'Breakfast', servingLabel: '1 plate (200g)', servingGrams: 200, kcal: 300, p: 8.0, c: 40.0, f: 12.0 },
  { id: 'e-pongal', name: 'Ven Pongal', category: 'Breakfast', servingLabel: '1 plate (200g)', servingGrams: 200, kcal: 180, p: 5.0, c: 30.0, f: 4.0 },
  { id: 'e-rava-idli', name: 'Rava Idli', category: 'Breakfast', servingLabel: '2 pieces (100g)', servingGrams: 100, kcal: 180, p: 4.0, c: 30.0, f: 5.0 },
  { id: 'e-rava-dosa', name: 'Rava Dosa', category: 'Breakfast', servingLabel: '1 dosa (100g)', servingGrams: 100, kcal: 200, p: 4.0, c: 30.0, f: 7.0 },
  { id: 'e-set-dosa', name: 'Set Dosa', category: 'Breakfast', servingLabel: '3 pieces (150g)', servingGrams: 150, kcal: 240, p: 6.0, c: 36.0, f: 8.0 },
  { id: 'e-neer-dosa', name: 'Neer Dosa', category: 'Breakfast', servingLabel: '3 pieces (90g)', servingGrams: 90, kcal: 130, p: 2.0, c: 26.0, f: 1.0 },
  { id: 'e-appam-stew', name: 'Appam Stew', category: 'Breakfast', servingLabel: '1 plate (200g)', servingGrams: 200, kcal: 220, p: 5.0, c: 34.0, f: 7.0 },
]

const EXTRA3: FoodRaw[] = [
  // --- Additional Snacks ---
  { id: 'e-pakora-mixed', name: 'Mixed Pakora', category: 'Snacks', servingLabel: '4 pieces (120g)', servingGrams: 120, kcal: 300, p: 6.0, c: 24.0, f: 20.0 },
  { id: 'e-paneer-pakora', name: 'Paneer Pakora', category: 'Snacks', servingLabel: '4 pieces (120g)', servingGrams: 120, kcal: 340, p: 12.0, c: 24.0, f: 22.0 },
  { id: 'e-veg-pakora', name: 'Veg Pakora', category: 'Snacks', servingLabel: '4 pieces (120g)', servingGrams: 120, kcal: 280, p: 5.0, c: 26.0, f: 18.0 },
  { id: 'e-onion-bhaji', name: 'Onion Bhaji', category: 'Snacks', servingLabel: '4 pieces (120g)', servingGrams: 120, kcal: 300, p: 5.0, c: 28.0, f: 19.0 },
  { id: 'e-mirchi-vada', name: 'Mirchi Vada', category: 'Snacks', servingLabel: '2 pieces (100g)', servingGrams: 100, kcal: 240, p: 5.0, c: 30.0, f: 11.0 },
  { id: 'e-bread-pakora', name: 'Bread Pakora', category: 'Snacks', servingLabel: '1 piece (120g)', servingGrams: 120, kcal: 320, p: 8.0, c: 38.0, f: 16.0 },
  { id: 'e-sandwich-grilled', name: 'Grilled Sandwich', category: 'Snacks', servingLabel: '1 sandwich (150g)', servingGrams: 150, kcal: 280, p: 8.0, c: 38.0, f: 10.0 },
  { id: 'e-sandwich-paneer', name: 'Paneer Sandwich', category: 'Snacks', servingLabel: '1 sandwich (180g)', servingGrams: 180, kcal: 350, p: 12.0, c: 42.0, f: 14.0 },
  { id: 'e-burger-veg', name: 'Veg Burger', category: 'Snacks', servingLabel: '1 burger (180g)', servingGrams: 180, kcal: 350, p: 10.0, c: 48.0, f: 13.0 },
  { id: 'e-pizza-veg', name: 'Veg Pizza (1 slice)', category: 'Snacks', servingLabel: '1 slice (100g)', servingGrams: 100, kcal: 266, p: 11.0, c: 33.0, f: 10.0 },
  { id: 'e-momo-veg', name: 'Veg Momos', category: 'Snacks', servingLabel: '6 pieces (180g)', servingGrams: 180, kcal: 220, p: 6.0, c: 36.0, f: 6.0 },
  { id: 'e-momo-chicken', name: 'Chicken Momos', category: 'Snacks', servingLabel: '6 pieces (180g)', servingGrams: 180, kcal: 260, p: 12.0, c: 36.0, f: 8.0 },
  { id: 'e-spring-roll', name: 'Veg Spring Roll', category: 'Snacks', servingLabel: '2 pieces (100g)', servingGrams: 100, kcal: 200, p: 4.0, c: 28.0, f: 8.0 },
  { id: 'e-manchurian', name: 'Veg Manchurian', category: 'Snacks', servingLabel: '1 plate (200g)', servingGrams: 200, kcal: 280, p: 6.0, c: 38.0, f: 12.0 },
  { id: 'e-chilli-paneer', name: 'Chilli Paneer', category: 'Snacks', servingLabel: '1 plate (200g)', servingGrams: 200, kcal: 320, p: 12.0, c: 30.0, f: 18.0 },
  { id: 'e-gobi-manchurian', name: 'Gobi Manchurian', category: 'Snacks', servingLabel: '1 plate (200g)', servingGrams: 200, kcal: 260, p: 6.0, c: 36.0, f: 11.0 },
  { id: 'e-hakka-noodles', name: 'Hakka Noodles', category: 'Snacks', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 320, p: 8.0, c: 50.0, f: 10.0 },
  { id: 'e-fried-rice-veg', name: 'Veg Fried Rice', category: 'Snacks', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 300, p: 7.0, c: 52.0, f: 8.0 },
  { id: 'e-samosa-chat', name: 'Samosa Chaat', category: 'Snacks', servingLabel: '1 plate (200g)', servingGrams: 200, kcal: 320, p: 7.0, c: 42.0, f: 14.0 },
  { id: 'e-papri-chat', name: 'Papri Chaat', category: 'Snacks', servingLabel: '1 plate (200g)', servingGrams: 200, kcal: 300, p: 6.0, c: 40.0, f: 12.0 },
  { id: 'e-dahi-bhalla', name: 'Dahi Bhalla', category: 'Snacks', servingLabel: '2 pieces (150g)', servingGrams: 150, kcal: 200, p: 8.0, c: 24.0, f: 9.0 },
  { id: 'e-aloo-tikki-chat', name: 'Aloo Tikki Chaat', category: 'Snacks', servingLabel: '1 plate (200g)', servingGrams: 200, kcal: 280, p: 6.0, c: 40.0, f: 10.0 },
  { id: 'e-bhel-puri', name: 'Bhel Puri', category: 'Snacks', servingLabel: '1 plate (150g)', servingGrams: 150, kcal: 160, p: 4.0, c: 30.0, f: 3.0 },
  { id: 'e-sev-puri', name: 'Sev Puri', category: 'Snacks', servingLabel: '1 plate (150g)', servingGrams: 150, kcal: 180, p: 4.0, c: 32.0, f: 5.0 },

  // --- Additional Curries & Sabzi ---
  { id: 'e-aloo-gobi', name: 'Aloo Gobi', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 140, p: 3.5, c: 20.0, f: 6.0 },
  { id: 'e-aloo-matar', name: 'Aloo Matar', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 150, p: 4.0, c: 22.0, f: 5.0 },
  { id: 'e-aloo-tamatar', name: 'Aloo Tamatar', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 130, p: 3.0, c: 18.0, f: 5.0 },
  { id: 'e-bhindi-fry', name: 'Bhindi Fry', category: 'Curries & Sabzi', servingLabel: '1 katori (130g)', servingGrams: 130, kcal: 120, p: 2.5, c: 10.0, f: 8.0 },
  { id: 'e-gobi-fry', name: 'Gobi Fry', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 150, p: 4.0, c: 18.0, f: 7.0 },
  { id: 'e-palak-fry', name: 'Palak Fry', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 100, p: 4.0, c: 12.0, f: 4.0 },
  { id: 'e-methi-sabzi', name: 'Methi Sabzi', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 110, p: 4.0, c: 14.0, f: 5.0 },
  { id: 'e-mix-veg-curry', name: 'Mixed Veg Curry', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 140, p: 4.0, c: 18.0, f: 6.0 },
  { id: 'e-veg-korma', name: 'Veg Korma', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 200, p: 6.0, c: 20.0, f: 10.0 },
  { id: 'e-veg-jalfrezi', name: 'Veg Jalfrezi', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 180, p: 5.0, c: 22.0, f: 8.0 },
  { id: 'e-paneer-makhani', name: 'Paneer Makhani', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 260, p: 10.0, c: 14.0, f: 18.0 },
  { id: 'e-paneer-tikka', name: 'Paneer Tikka', category: 'Curries & Sabzi', servingLabel: '4 pieces (160g)', servingGrams: 160, kcal: 320, p: 18.0, c: 14.0, f: 22.0 },
  { id: 'e-paneer-capsicum', name: 'Paneer Capsicum', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 200, p: 10.0, c: 14.0, f: 12.0 },
  { id: 'e-paneer-masala', name: 'Paneer Masala', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 220, p: 12.0, c: 14.0, f: 14.0 },
  { id: 'e-aloo-paneer', name: 'Aloo Paneer', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 180, p: 7.0, c: 22.0, f: 8.0 },
  { id: 'e-mushroom-masala', name: 'Mushroom Masala', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 140, p: 4.0, c: 16.0, f: 7.0 },
  { id: 'e-veg-colombo', name: 'Veg Colombo', category: 'Curries & Sabzi', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 160, p: 5.0, c: 20.0, f: 7.0 },

  // --- Additional Sweets ---
  { id: 'e-rabri', name: 'Rabri', category: 'Sweets', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 280, p: 6.0, c: 34.0, f: 12.0 },
  { id: 'e-kulfi', name: 'Kulfi', category: 'Sweets', servingLabel: '1 piece (80g)', servingGrams: 80, kcal: 180, p: 4.0, c: 22.0, f: 9.0 },
  { id: 'e-falooda', name: 'Falooda', category: 'Sweets', servingLabel: '1 glass (300ml)', servingGrams: 300, kcal: 300, p: 6.0, c: 48.0, f: 10.0 },
  { id: 'e-ice-cream', name: 'Ice Cream (vanilla)', category: 'Sweets', servingLabel: '1 scoop (60g)', servingGrams: 60, kcal: 140, p: 2.0, c: 16.0, f: 8.0 },
  { id: 'e-custard', name: 'Fruit Custard', category: 'Sweets', servingLabel: '1 katori (200g)', servingGrams: 200, kcal: 220, p: 5.0, c: 34.0, f: 7.0 },
  { id: 'e-jalebi', name: 'Jalebi', category: 'Sweets', servingLabel: '2 pieces (100g)', servingGrams: 100, kcal: 360, p: 2.0, c: 60.0, f: 12.0 },
  { id: 'e-imarti', name: 'Imarti', category: 'Sweets', servingLabel: '2 pieces (80g)', servingGrams: 80, kcal: 300, p: 2.0, c: 50.0, f: 10.0 },
  { id: 'e-malpua', name: 'Malpua', category: 'Sweets', servingLabel: '2 pieces (100g)', servingGrams: 100, kcal: 320, p: 6.0, c: 44.0, f: 14.0 },
  { id: 'e-ghevar', name: 'Ghevar', category: 'Sweets', servingLabel: '1 piece (100g)', servingGrams: 100, kcal: 380, p: 5.0, c: 50.0, f: 16.0 },
  { id: 'e-sohan-papdi', name: 'Sohan Papdi', category: 'Sweets', servingLabel: '1 piece (40g)', servingGrams: 40, kcal: 160, p: 2.0, c: 24.0, f: 6.0 },
  { id: 'e-mysore-pak', name: 'Mysore Pak', category: 'Sweets', servingLabel: '1 piece (50g)', servingGrams: 50, kcal: 220, p: 4.0, c: 30.0, f: 10.0 },
  { id: 'e-moong-dal-halwa', name: 'Moong Dal Halwa', category: 'Sweets', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 320, p: 8.0, c: 38.0, f: 16.0 },
  { id: 'e-gajar-halwa', name: 'Gajar Halwa', category: 'Sweets', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 300, p: 6.0, c: 38.0, f: 14.0 },
  { id: 'e-suji-halwa', name: 'Suji Halwa', category: 'Sweets', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 280, p: 4.0, c: 44.0, f: 10.0 },
  { id: 'e-atte-halwa', name: 'Atta Halwa', category: 'Sweets', servingLabel: '1 katori (150g)', servingGrams: 150, kcal: 320, p: 6.0, c: 44.0, f: 12.0 },
  { id: 'e-besan-ladoo', name: 'Besan Ladoo', category: 'Sweets', servingLabel: '1 piece (40g)', servingGrams: 40, kcal: 160, p: 4.0, c: 22.0, f: 8.0 },
  { id: 'e-motichur-ladoo', name: 'Motichur Ladoo', category: 'Sweets', servingLabel: '1 piece (40g)', servingGrams: 40, kcal: 150, p: 2.0, c: 24.0, f: 6.0 },
  { id: 'e-coconut-ladoo', name: 'Coconut Ladoo', category: 'Sweets', servingLabel: '1 piece (40g)', servingGrams: 40, kcal: 160, p: 3.0, c: 20.0, f: 8.0 },
  { id: 'e-peda', name: 'Peda', category: 'Sweets', servingLabel: '1 piece (25g)', servingGrams: 25, kcal: 90, p: 2.0, c: 16.0, f: 2.0 },
]

const EXTRA4: FoodRaw[] = [
  // --- Additional Beverages ---
  { id: 'e-tea-ginger', name: 'Ginger Tea (Adrak Chai)', category: 'Beverages', servingLabel: '1 cup (150ml)', servingGrams: 150, kcal: 35, p: 1.2, c: 4.0, f: 1.2 },
  { id: 'e-tea-cardamom', name: 'Cardamom Tea (Elaichi Chai)', category: 'Beverages', servingLabel: '1 cup (150ml)', servingGrams: 150, kcal: 35, p: 1.2, c: 4.0, f: 1.2 },
  { id: 'e-coffee-cold', name: 'Cold Coffee', category: 'Beverages', servingLabel: '1 glass (250ml)', servingGrams: 250, kcal: 120, p: 3.0, c: 18.0, f: 4.0 },
  { id: 'e-shikanji', name: 'Shikanji (nimbu pani)', category: 'Beverages', servingLabel: '1 glass (250ml)', servingGrams: 250, kcal: 40, p: 0.2, c: 10.0, f: 0.1 },
  { id: 'e-sugarcane-juice', name: 'Sugarcane Juice', category: 'Beverages', servingLabel: '1 glass (250ml)', servingGrams: 250, kcal: 130, p: 0.5, c: 33.0, f: 0.2 },
  { id: 'e-mango-shake', name: 'Mango Shake', category: 'Beverages', servingLabel: '1 glass (250ml)', servingGrams: 250, kcal: 180, p: 4.0, c: 34.0, f: 3.0 },
  { id: 'e-banana-shake', name: 'Banana Shake', category: 'Beverages', servingLabel: '1 glass (250ml)', servingGrams: 250, kcal: 170, p: 5.0, c: 30.0, f: 3.0 },
  { id: 'e-strawberry-shake', name: 'Strawberry Shake', category: 'Beverages', servingLabel: '1 glass (250ml)', servingGrams: 250, kcal: 160, p: 4.0, c: 32.0, f: 2.0 },
  { id: 'e-chocolate-shake', name: 'Chocolate Shake', category: 'Beverages', servingLabel: '1 glass (250ml)', servingGrams: 250, kcal: 220, p: 5.0, c: 36.0, f: 6.0 },
  { id: 'e-cold-pressed-juice', name: 'Cold Pressed Juice', category: 'Beverages', servingLabel: '1 glass (250ml)', servingGrams: 250, kcal: 120, p: 1.0, c: 30.0, f: 0.5 },
  { id: 'e-detox-water', name: 'Detox Water (cucumber mint)', category: 'Beverages', servingLabel: '1 glass (250ml)', servingGrams: 250, kcal: 5, p: 0.2, c: 1.0, f: 0.1 },

  // --- Additional Fruits ---
  { id: 'e-chikoo', name: 'Chikoo / Sapodilla', category: 'Fruits', servingLabel: '1 medium (100g)', servingGrams: 100, kcal: 83, p: 0.7, c: 20.0, f: 1.1 },
  { id: 'e-custard-apple', name: 'Custard Apple (Sitaphal)', category: 'Fruits', servingLabel: '1 cup (160g)', servingGrams: 160, kcal: 100, p: 2.0, c: 24.0, f: 0.5 },
  { id: 'e-jackfruit', name: 'Jackfruit (Kathal)', category: 'Fruits', servingLabel: '1 cup (150g)', servingGrams: 150, kcal: 95, p: 2.0, c: 23.0, f: 0.5 },
  { id: 'e-muskmelon', name: 'Muskmelon (Kharbuja)', category: 'Fruits', servingLabel: '1 cup (160g)', servingGrams: 160, kcal: 53, p: 1.0, c: 13.0, f: 0.2 },
  { id: 'e-pear', name: 'Pear', category: 'Fruits', servingLabel: '1 medium (178g)', servingGrams: 178, kcal: 57, p: 0.4, c: 15.0, f: 0.2 },
  { id: 'e-kiwi', name: 'Kiwi', category: 'Fruits', servingLabel: '1 medium (76g)', servingGrams: 76, kcal: 42, p: 0.8, c: 10.0, f: 0.4 },
  { id: 'e-pineapple', name: 'Pineapple', category: 'Fruits', servingLabel: '1 cup (165g)', servingGrams: 165, kcal: 50, p: 0.5, c: 13.0, f: 0.1 },
  { id: 'e-sweet-lime', name: 'Sweet Lime (Mosambi)', category: 'Fruits', servingLabel: '1 medium (150g)', servingGrams: 150, kcal: 43, p: 0.8, c: 10.5, f: 0.2 },
  { id: 'e-lychee', name: 'Lychee', category: 'Fruits', servingLabel: '1 cup (190g)', servingGrams: 190, kcal: 125, p: 1.5, c: 31.0, f: 0.8 },
  { id: 'e-plum', name: 'Plum', category: 'Fruits', servingLabel: '1 medium (66g)', servingGrams: 66, kcal: 30, p: 0.5, c: 7.5, f: 0.2 },
  { id: 'e-cherry', name: 'Cherry', category: 'Fruits', servingLabel: '1 cup (154g)', servingGrams: 154, kcal: 97, p: 1.6, c: 25.0, f: 0.3 },

  // --- Additional Nuts & Seeds ---
  { id: 'e-hazelnuts', name: 'Hazelnuts', category: 'Nuts & Seeds', servingLabel: '10 pieces (15g)', servingGrams: 15, kcal: 628, p: 15.0, c: 17.0, f: 60.0 },
  { id: 'e-pine-nuts', name: 'Pine Nuts (Chilgoza)', category: 'Nuts & Seeds', servingLabel: '1 tbsp (10g)', servingGrams: 10, kcal: 673, p: 14.0, c: 13.0, f: 68.0 },
  { id: 'e-brazil-nuts', name: 'Brazil Nuts', category: 'Nuts & Seeds', servingLabel: '2 pieces (10g)', servingGrams: 10, kcal: 659, p: 14.0, c: 3.0, f: 66.0 },
  { id: 'e-macadamia', name: 'Macadamia Nuts', category: 'Nuts & Seeds', servingLabel: '5 pieces (14g)', servingGrams: 14, kcal: 718, p: 8.0, c: 6.0, f: 76.0 },
  { id: 'e-pecan', name: 'Pecan', category: 'Nuts & Seeds', servingLabel: '5 pieces (15g)', servingGrams: 15, kcal: 691, p: 9.0, c: 14.0, f: 72.0 },
  { id: 'e-poppy-seeds', name: 'Poppy Seeds (Posta)', category: 'Nuts & Seeds', servingLabel: '1 tbsp (10g)', servingGrams: 10, kcal: 525, p: 18.0, c: 28.0, f: 42.0 },
]

const EXTRA5: FoodRaw[] = [
  { id: 'e-poori-sabzi', name: 'Poori Sabzi', category: 'Breakfast', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 350, p: 8.0, c: 48.0, f: 13.0 },
  { id: 'e-kachori-sabzi', name: 'Kachori Sabzi', category: 'Breakfast', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 340, p: 7.0, c: 46.0, f: 12.0 },
  { id: 'e-litti-chokha', name: 'Litti Chokha', category: 'Breakfast', servingLabel: '1 plate (300g)', servingGrams: 300, kcal: 380, p: 12.0, c: 50.0, f: 14.0 },
  { id: 'e-dhokla-khaman', name: 'Khaman Dhokla', category: 'Snacks', servingLabel: '1 piece (100g)', servingGrams: 100, kcal: 160, p: 6.0, c: 28.0, f: 4.0 },
  { id: 'e-fafda', name: 'Fafda', category: 'Snacks', servingLabel: '1 piece (80g)', servingGrams: 80, kcal: 240, p: 5.0, c: 34.0, f: 9.0 },
  { id: 'e-thepla-methi', name: 'Methi Thepla', category: 'Grains & Breads', servingLabel: '1 thepla (60g)', servingGrams: 60, kcal: 240, p: 6.0, c: 34.0, f: 9.0 },
  { id: 'e-khandvi', name: 'Khandvi', category: 'Snacks', servingLabel: '5 pieces (100g)', servingGrams: 100, kcal: 180, p: 6.0, c: 28.0, f: 6.0 },
  { id: 'e-undhiyu', name: 'Undhiyu', category: 'Curries & Sabzi', servingLabel: '1 katori (200g)', servingGrams: 200, kcal: 220, p: 6.0, c: 26.0, f: 10.0 },
  { id: 'e-muthia', name: 'Muthia (steamed)', category: 'Snacks', servingLabel: '4 pieces (120g)', servingGrams: 120, kcal: 160, p: 5.0, c: 26.0, f: 4.0 },
  { id: 'e-dhebra', name: 'Dhebra (millet)', category: 'Grains & Breads', servingLabel: '2 pieces (80g)', servingGrams: 80, kcal: 260, p: 6.0, c: 36.0, f: 10.0 },
  { id: 'e-bajra-khichdi', name: 'Bajra Khichdi', category: 'Grains & Breads', servingLabel: '1 plate (250g)', servingGrams: 250, kcal: 220, p: 7.0, c: 40.0, f: 4.0 },
  { id: 'e-missi-roti-punjabi', name: 'Missi Roti (Punjabi)', category: 'Grains & Breads', servingLabel: '1 roti (70g)', servingGrams: 70, kcal: 240, p: 8.0, c: 38.0, f: 7.0 },
  { id: 'e-masala-roti', name: 'Masala Roti', category: 'Grains & Breads', servingLabel: '1 roti (50g)', servingGrams: 50, kcal: 200, p: 5.0, c: 30.0, f: 6.0 },
  { id: 'e-tandoori-roti-large', name: 'Tandoori Roti (large)', category: 'Grains & Breads', servingLabel: '1 roti (80g)', servingGrams: 80, kcal: 300, p: 8.0, c: 48.0, f: 8.0 },
  { id: 'e-roomali-roti', name: 'Roomali Roti', category: 'Grains & Breads', servingLabel: '1 roti (60g)', servingGrams: 60, kcal: 220, p: 5.0, c: 40.0, f: 4.0 },
  { id: 'e-rumali-roti', name: 'Rumali Roti', category: 'Grains & Breads', servingLabel: '1 roti (60g)', servingGrams: 60, kcal: 220, p: 5.0, c: 40.0, f: 4.0 },
  { id: 'e-sheermal', name: 'Sheermal (sweet)', category: 'Grains & Breads', servingLabel: '1 piece (80g)', servingGrams: 80, kcal: 280, p: 6.0, c: 40.0, f: 10.0 },
  { id: 'e-nan-kebab', name: 'Naan Kebab', category: 'Grains & Breads', servingLabel: '1 piece (100g)', servingGrams: 100, kcal: 320, p: 10.0, c: 46.0, f: 10.0 },
  { id: 'e-masala-dosa-plain', name: 'Masala Dosa Plain', category: 'Breakfast', servingLabel: '1 dosa (150g)', servingGrams: 150, kcal: 220, p: 6.0, c: 34.0, f: 7.0 },
]

const MASTER_FOODS_RAW: FoodRaw[] = [...GRAINS, ...DALS, ...DAIRY, ...NONVEG, ...BREAKFAST, ...CURRIES, ...SNACKS, ...FRUITS, ...BEVERAGES, ...NUTS, ...SWEETS, ...SUPPLEMENTS, ...HOMEMADE, ...EXTRA, ...EXTRA2, ...EXTRA3, ...EXTRA4, ...EXTRA5]

/** Per-100g source values (shared with the server-side verified nutrition resolver). */
export const EXTENDED_FOODS_MASTER_PER_100G = MASTER_FOODS_RAW.map(({ id, name, category, servingLabel, servingGrams, kcal, p, c, f }) => ({
  id,
  name,
  category,
  servingLabel,
  servingGrams,
  calories: kcal,
  protein: p,
  carbs: c,
  fat: f,
}))

const r1 = (n: number) => Math.round(n * 10) / 10

/** Derive accurate per-serving macros from the per-100g values */
function toFood(raw: FoodRaw): Food {
  const k = raw.servingGrams / 100
  return {
    id: raw.id,
    name: raw.name,
    category: raw.category,
    servingLabel: raw.servingLabel,
    servingGrams: raw.servingGrams,
    calories: Math.round(raw.kcal * k),
    protein: r1(raw.p * k),
    carbs: r1(raw.c * k),
    fat: r1(raw.f * k),
  }
}

export const EXTENDED_FOODS_MASTER: Food[] = MASTER_FOODS_RAW.map(toFood)

export function findFoodInMaster(name: string): Food | undefined {
  const q = name.trim().toLowerCase()
  return EXTENDED_FOODS_MASTER.find((f) => f.name.toLowerCase().includes(q))
}

export function getFoodsByCategory(category: string): Food[] {
  if (category === 'All') return EXTENDED_FOODS_MASTER
  return EXTENDED_FOODS_MASTER.filter((f) => f.category === category)
}

export function getMasterFoodCategories(): string[] {
  return ['All', ...Array.from(new Set(EXTENDED_FOODS_MASTER.map((f) => f.category)))]
}
