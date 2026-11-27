export const foodCategories = ["Platos","Fritos","Sopas","Bebidas","Dulces","Comida rápida"] as const
export type FoodCategory = typeof foodCategories[number]

export interface CulinaryProfile {
  origin: string
  description: string
  category: FoodCategory
}

// Typical preparations from the V2 design. These describe dishes, not an individual seller’s recipe.
export const culinaryProfiles: Readonly<Record<number, CulinaryProfile>> = {
  1: { origin: "Barranquilla · Barrio Abajo", description: "Arroz de lisa seca acompañado con bollo de yuca, suero y ensalada fresca.", category: "Platos" },
  2: { origin: "Soledad, Atlántico", description: "Embutido pequeño y especiado, servido tradicionalmente con limón y bollo limpio.", category: "Fritos" },
  3: { origin: "Luruaco, Atlántico", description: "Masa de maíz frita rellena con huevo, crocante por fuera y suave por dentro.", category: "Fritos" },
  4: { origin: "Litoral del Atlántico", description: "Pescado entero frito con arroz de coco, patacón y ensalada costeña.", category: "Platos" },
  5: { origin: "Sabanalarga y sabanas del Caribe", description: "Sopa espesa de guandú, tubérculos y carne salada, típica de temporada.", category: "Sopas" },
  6: { origin: "Barranquilla y municipios ribereños", description: "Arroz sazonado con carnes y verduras, envuelto y cocido en hoja de bijao.", category: "Platos" },
  7: { origin: "Malambo y ribera oriental", description: "Bollo de yuca de textura firme, servido con suero y queso costeño.", category: "Platos" },
  8: { origin: "Santo Tomás y ribera del Magdalena", description: "Mojarra preparada con sazón casera, acompañada de yuca y ensalada.", category: "Platos" },
  9: { origin: "Baranoa, Atlántico", description: "Chicharrón crocante servido con yuca cocida, limón y ají de la casa.", category: "Platos" },
  10: { origin: "Ribera del Magdalena", description: "Bocachico acompañado de arroz de coco, combinación típica de los pueblos ribereños.", category: "Platos" },
  11: { origin: "Barranquilla popular", description: "Panecillo de queso económico acompañado de chicha cremosa de arroz.", category: "Bebidas" },
  12: { origin: "Baranoa, Atlántico", description: "Porción callejera de cerdo crocante con yuca y limón recién cortado.", category: "Platos" },
  13: { origin: "Barranquilla y Soledad", description: "Masa de harina rellena de queso, enrollada y frita hasta quedar dorada.", category: "Fritos" },
  14: { origin: "Barranquilla, Atlántico", description: "Frito de yuca relleno de carne sazonada, clásico de desayunos y meriendas.", category: "Fritos" },
  15: { origin: "Soledad y Barranquilla", description: "Caldo sustancioso con mondongo, tubérculos, verduras y hierbas frescas.", category: "Sopas" },
  16: { origin: "Córdoba y Sucre · difundido en el Caribe", description: "Sopa cremosa de ñame con queso costeño y un toque de suero.", category: "Sopas" },
  17: { origin: "Baranoa y Sabanalarga", description: "Masa tierna de maíz tierno cocida en hoja y acompañada con queso costeño.", category: "Platos" },
  19: { origin: "Caribe colombiano", description: "Bebida roja y ácida preparada con corozo de palma, agua y azúcar.", category: "Bebidas" },
  20: { origin: "Atlántico y Caribe colombiano", description: "Batido espeso de zapote con leche, apreciado por su textura cremosa.", category: "Bebidas" },
  21: { origin: "Santo Tomás y ribera oriental", description: "Batido de níspero maduro, leche y hielo, dulce y de textura aterciopelada.", category: "Bebidas" },
  22: { origin: "Caribe colombiano", description: "Refresco agridulce de pulpa de tamarindo servido bien frío.", category: "Bebidas" },
  23: { origin: "Costa Caribe colombiana", description: "Bebida de panela, limón y hielo, muy común en carretillas y plazas.", category: "Bebidas" },
  24: { origin: "Cartagena y litoral Caribe", description: "Torta húmeda de yuca, coco, anís y queso costeño horneada lentamente.", category: "Dulces" },
  25: { origin: "Cartagena y Puerto Colombia", description: "Dulce de coco rallado y panela, cocido hasta quedar suave o tostado.", category: "Dulces" },
  26: { origin: "Sabanas del Caribe", description: "Dulce de tamarindo moldeado en pequeñas bolas cubiertas con azúcar.", category: "Dulces" },
  27: { origin: "Luruaco, Atlántico", description: "Tiras de papaya verde cocidas en almíbar con especias.", category: "Dulces" },
  28: { origin: "Palenque y región Caribe", description: "Dulce crocante de ajonjolí y panela, vendido en plazas y carreteras.", category: "Dulces" },
  29: { origin: "Sabanalarga y sabanas del Caribe", description: "Galleta artesanal de mantequilla, suave y quebradiza, preparada en horno tradicional.", category: "Dulces" },
  30: { origin: "Sur del Atlántico", description: "Dulce compacto de panela de sabor profundo y textura masticable.", category: "Dulces" },
  31: { origin: "Barranquilla nocturna", description: "Brocheta de carne asada con papa, verduras y salsas de la casa.", category: "Comida rápida" },
  32: { origin: "Barranquilla y Soledad", description: "Brocheta de pollo marinada y asada, servida con papa y salsa tártara.", category: "Comida rápida" },
  33: { origin: "Barranquilla · comida rápida", description: "Bandeja abundante de papas, carnes, queso, maíz, ensalada y varias salsas.", category: "Comida rápida" },
  34: { origin: "Barranquilla · comida rápida", description: "Papas fritas con salchicha, carnes, queso y salsas en una porción generosa.", category: "Comida rápida" },
  35: { origin: "Barranquilla · comida rápida", description: "Pollo asado cortado sobre papas, maíz, queso y salsas cremosas.", category: "Comida rápida" },
  36: { origin: "Costa Caribe colombiana", description: "Jugo espeso de mango maduro, agua o leche y abundante hielo.", category: "Bebidas" },
  37: { origin: "Carretillas del Caribe", description: "Mango verde cortado y sazonado con sal, pimienta y limón.", category: "Bebidas" },
  38: { origin: "Barranquilla y litoral Caribe", description: "Sopa casera de pescado con verduras, hierbas y caldo concentrado.", category: "Sopas" },
  39: { origin: "Carretillas de Barranquilla", description: "Bebida roja de frutas picadas en jugo dulce, servida con mucho hielo.", category: "Bebidas" },
}
