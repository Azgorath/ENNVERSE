const goeticNames = [
  "Bael", "Agares", "Vassago", "Samigina", "Marbas", "Valefor", "Amon", "Barbatos",
  "Paimon", "Buer", "Gusion", "Sitri", "Beleth", "Leraje", "Eligos", "Zepar",
  "Botis", "Bathin", "Sallos", "Purson", "Marax", "Ipos", "Aim", "Naberius",
  "Glasya-Labolas", "Bune", "Ronove", "Berith", "Astaroth", "Forneus", "Foras", "Asmoday",
  "Gaap", "Furfur", "Marchosias", "Stolas", "Phenex", "Halphas", "Malphas", "Raum",
  "Focalor", "Vepar", "Sabnock", "Shax", "Vine", "Bifrons", "Vual", "Haagenti",
  "Crocell", "Furcas", "Balam", "Alloces", "Caim", "Murmur", "Orobas", "Gremory",
  "Ose", "Amy", "Orias", "Vapula", "Zagan", "Valac", "Andras", "Haures",
  "Andrealphus", "Cimejes", "Amdusias", "Belial", "Decarabia", "Seere", "Dantalion", "Andromalius"
];

const otherDemonicNames = [
  "Asmodeus", "Beelzebub", "Mammon", "Leviathan", "Abaddon", "Azazel", "Apollyon",
  "Belphegor", "Moloch", "Baphomet", "Lilitu", "Incubus", "Succubus", "Naamah", "Samael"
];

const spiritualNames = [
  "Aum (Om)", "Green Tara", "Avalokiteshvara", "Medicine Buddha", "White Tara", "Manjushri",
  "Ganesh", "Shiva", "Lakshmi", "Saraswati", "Hanuman", "Kuan Yin"
];

const catalog = [
  { name: "Lucifer", category: "Lucifer Enn", description: "A catalog entry for a Lucifer-focused chant. No verified chant text or audio is included." },
  { name: "Lilith", category: "Lilith Enn", description: "A catalog entry for a Lilith-focused chant. No verified chant text or audio is included." },
  ...goeticNames.map((name) => ({ name, category: "Goetic Demons", description: `Catalog reference for ${name}. No verified chant text or audio is included.` })),
  ...otherDemonicNames.map((name) => ({ name, category: "All Demonic Entities", description: `Catalog reference for ${name}. No verified chant text or audio is included.` })),
  ...spiritualNames.map((name) => ({ name, category: "Other Spiritual Chants", description: `Catalog reference for ${name}. No verified chant text or audio is included.` }))
];

export const categories = [
  { name: "Lucifer Enn", symbol: "✧", tone: "violet", description: "A focused shelf for Lucifer-related chant references." },
  { name: "Lilith Enn", symbol: "☾", tone: "rose", description: "A focused shelf for Lilith-related chant references." },
  { name: "Goetic Demons", symbol: "⬡", tone: "blue", description: "Names filed under the Goetic Demons catalog." },
  { name: "All Demonic Entities", symbol: "◈", tone: "amber", description: "All demonic-entity catalog references across the library." },
  { name: "Other Spiritual Chants", symbol: "✺", tone: "teal", description: "A place for other spiritual chant references." }
];

export const chants = catalog.map((entry, index) => ({
  id: `catalog-${String(index + 1).padStart(3, "0")}`,
  ...entry,
  source: "catalog",
  audioStatus: "Audio Not Available"
}));
