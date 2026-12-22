export const PET_SPECIES_SUGGESTIONS: readonly string[] = [
  'Cão',
  'Gato',
  'Ave',
  'Coelho',
  'Hamster',
  'Porquinho-da-índia',
  'Chinchila',
  'Ferret (Furão)',
  'Rato / Camundongo',
  'Peixe',
  'Tartaruga / Jabuti',
  'Iguana',
  'Gecko / Lagarto',
  'Serpente',
  'Cavalo',
  'Bovino',
  'Caprino',
  'Ovino',
  'Suíno',
  'Outro',
] as const;

export const PET_BREEDS_BY_SPECIES: Record<string, readonly string[]> = {
  cao: [
    'SRD (Sem Raça Definida)',
    'Golden Retriever',
    'Labrador Retriever',
    'Shih Tzu',
    'Yorkshire Terrier',
    'Bulldog Francês',
    'Bulldog Inglês',
    'Poodle',
    'Spitz Alemão (Lulu da Pomerânia)',
    'Pinscher',
    'Pug',
    'Dachshund (Salsicha)',
    'Border Collie',
    'Pastor Alemão',
    'Husky Siberiano',
    'Pit Bull',
    'Rottweiler',
    'Boxer',
    'Beagle',
    'Maltês',
    'Chihuahua',
    'Chow Chow',
    'Akita',
    'Doberman',
    'Schnauzer',
    'Cocker Spaniel',
    'Bernese',
    'Jack Russell',
    'Weimaraner',
    'Lhasa Apso',
    'Basset Hound',
    'Shar-Pei',
    'Samoieda',
  ],
  gato: [
    'SRD (Sem Raça Definida)',
    'Siamês',
    'Persa',
    'Maine Coon',
    'Ragdoll',
    'Bengal',
    'Angorá',
    'Sphynx',
    'British Shorthair',
    'Scottish Fold',
    'Azul Russo',
    'Birmanês',
    'Abissínio',
    'Himalaio',
    'Norueguês da Floresta',
    'Savannah',
    'Exótico',
  ],
  ave: [
    'Calopsita',
    'Periquito Australiano',
    'Papagaio',
    'Agapornis',
    'Canário',
    'Cacatua',
    'Arara',
    'Ring Neck',
    'Jandaia',
    'Tucano',
    'Diamante de Gould',
    'Coleiro',
    'Curió',
    'Galinha',
    'Pato',
    'Pavão',
  ],
  coelho: [
    'SRD',
    'Mini Lop',
    'Holland Lop',
    'Lionhead',
    'Mini Rex',
    'Netherland Dwarf',
    'Angorá',
    'Nova Zelândia',
    'Gigante de Flandres',
    'Hotot',
  ],
  hamster: [
    'Sírio',
    'Anão Russo (Campbell)',
    'Winter White',
    'Roborovski',
    'Chinês',
  ],
  'porquinho-da-india': [
    'Pelo Curto (Inglês)',
    'Abissínio',
    'Peruano',
    'Sheltie',
    'Teddy',
    'Skinny',
    'Coroado',
  ],
  chinchila: [
    'Cinza Padrão',
    'Bege',
    'Branco',
    'Preto Veludo',
    'Violeta',
  ],
  ferret: [
    'Standard',
    'Sable',
    'Albino',
    'Cinnamon',
    'Chocolate',
    'Silver',
  ],
  rato: [
    'Twister (Dumbo)',
    'Twister Standard',
    'Topolino',
    'Camundongo (Mus musculus)',
  ],
  peixe: [
    'Betta',
    'Kinguio (Peixe Dourado)',
    'Guppy',
    'Neon',
    'Oscar',
    'Acará-disco',
    'Acará-bandeira',
    'Carpa Koi',
    'Tetra',
    'Molinésia',
    'Plati',
  ],
  tartaruga: [
    'Jabuti-piranga',
    'Jabuti-tinga',
    "Tigre d'água",
    'Tartaruga-de-orelha-vermelha',
    'Tartaruga-caixa',
  ],
  iguana: [
    'Iguana-verde',
    'Iguana-vermelha',
    'Iguana-azul',
  ],
  lagarto: [
    'Gecko Leopardo',
    'Dragão Barbudo (Pogona)',
    'Teiú',
    'Camaleão',
    'Gecko-de-crista',
  ],
  serpente: [
    'Corn Snake',
    'Jiboia',
    'Python Bola (Ball Python)',
    'King Snake',
    'Milk Snake',
  ],
  cavalo: [
    'Quarto de Milha',
    'Mangalarga Marchador',
    'Crioulo',
    'Puro Sangue Inglês',
    'Árabe',
    'Appaloosa',
    'Lusitano',
    'Friesian',
    'SRD',
  ],
  bovino: [
    'Nelore',
    'Holandesa',
    'Girolando',
    'Angus',
    'Gir',
    'Jersey',
    'Brahman',
    'Guzerá',
  ],
  caprino: [
    'Saanen',
    'Boer',
    'Anglonubiana',
    'Parda Alpina',
    'Toggenburg',
  ],
  ovino: [
    'Dorper',
    'Santa Inês',
    'Texel',
    'Suffolk',
    'Morada Nova',
  ],
  suino: [
    'Mini Pig',
    'Landrace',
    'Large White',
    'Duroc',
    'Pietrain',
  ],
};

function normalizeKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

export function getBreedSuggestionsForSpecies(species: string): readonly string[] {
  const s = normalizeKey(species);
  if (!s) return ['SRD (Sem Raça Definida)'];

  if (s.includes('cao') || s.includes('cachorr') || s.includes('canin')) return PET_BREEDS_BY_SPECIES.cao;
  if (s.includes('gat') || s.includes('felin')) return PET_BREEDS_BY_SPECIES.gato;
  if (s.includes('ave') || s.includes('passar') || s.includes('papagai') || s.includes('calopsit')) return PET_BREEDS_BY_SPECIES.ave;
  if (s.includes('coelh') || s.includes('lepor')) return PET_BREEDS_BY_SPECIES.coelho;
  if (s.includes('hamster')) return PET_BREEDS_BY_SPECIES.hamster;
  if (s.includes('porquinho')) return PET_BREEDS_BY_SPECIES['porquinho-da-india'];
  if (s.includes('chinchila')) return PET_BREEDS_BY_SPECIES.chinchila;
  if (s.includes('ferret') || s.includes('furao')) return PET_BREEDS_BY_SPECIES.ferret;
  if (s.includes('rato') || s.includes('camundong') || s.includes('twister')) return PET_BREEDS_BY_SPECIES.rato;
  if (s.includes('peix')) return PET_BREEDS_BY_SPECIES.peixe;
  if (s.includes('tartarug') || s.includes('jabuti') || s.includes('quelon')) return PET_BREEDS_BY_SPECIES.tartaruga;
  if (s.includes('iguana')) return PET_BREEDS_BY_SPECIES.iguana;
  if (s.includes('gecko') || s.includes('lagart') || s.includes('pogona')) return PET_BREEDS_BY_SPECIES.lagarto;
  if (s.includes('serpent') || s.includes('cobra')) return PET_BREEDS_BY_SPECIES.serpente;
  if (s.includes('caval') || s.includes('equin')) return PET_BREEDS_BY_SPECIES.cavalo;
  if (s.includes('bovin') || s.includes('vaca') || s.includes('boi')) return PET_BREEDS_BY_SPECIES.bovino;
  if (s.includes('caprin') || s.includes('cabr') || s.includes('bode')) return PET_BREEDS_BY_SPECIES.caprino;
  if (s.includes('ovin') || s.includes('ovelh') || s.includes('carneir')) return PET_BREEDS_BY_SPECIES.ovino;
  if (s.includes('suin') || s.includes('porc')) return PET_BREEDS_BY_SPECIES.suino;

  return ['SRD (Sem Raça Definida)'];
}

export const VET_SPECIALTY_SUGGESTIONS: readonly string[] = [
  'Clínica Geral',
  'Cirurgia Geral',
  'Cardiologia',
  'Dermatologia',
  'Oftalmologia',
  'Ortopedia',
  'Neurologia',
  'Oncologia',
  'Odontologia',
  'Endocrinologia',
  'Gastroenterologia',
  'Nefrologia e Urologia',
  'Anestesiologia',
  'Diagnóstico por Imagem',
  'Patologia Clínica',
  'Medicina Felina',
  'Animais Silvestres e Exóticos',
  'Medicina de Aves',
  'Medicina Equina',
  'Animais de Grande Porte',
  'Reprodução e Obstetrícia',
  'Fisioterapia e Reabilitação',
  'Nutrição Veterinária',
  'Comportamento Animal',
  'Emergência e Terapia Intensiva',
] as const;
