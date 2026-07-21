export type WidgetType =
  | 'progression_1rm'
  | 'recent_patients'
  | 'trial_or_coming'
  | 'stats'
  | 'recent_sessions'

export interface WidgetDefinition {
  type: WidgetType
  label: string
  description: string
  icon: string
  defaultW: number
  defaultH: number
  minW: number
  minH: number
  maxW?: number
  maxH?: number
}

export const WIDGET_REGISTRY: Record<WidgetType, WidgetDefinition> = {
  progression_1rm: {
    type: 'progression_1rm',
    label: 'Progression 1RM',
    description: 'Évolution du meilleur 1RM estimé sur vos sessions de la semaine.',
    icon: '📈',
    defaultW: 7,
    defaultH: 4,
    minW: 5,
    minH: 4,
    maxH: 4,
  },
  recent_patients: {
    type: 'recent_patients',
    label: 'Patients récents',
    description: 'Liste des derniers patients vus en session.',
    icon: '👥',
    defaultW: 4,
    defaultH: 3,
    minW: 3,
    minH: 2,
  },
  trial_or_coming: {
    type: 'trial_or_coming',
    label: 'Essai / À venir',
    description: "Statut de votre période d'essai ou fonctionnalités à venir.",
    icon: '🚀',
    defaultW: 2,
    defaultH: 3,
    minW: 2,
    minH: 3,
    maxH: 3,
    maxW: 4,
  },
  stats: {
    type: 'stats',
    label: 'Statistiques',
    description: "Vue d'ensemble de vos métriques clés du mois.",
    icon: '📊',
    defaultW: 5,
    defaultH: 4,
    minW: 4,
    minH: 3,
  },
  recent_sessions: {
    type: 'recent_sessions',
    label: 'Sessions récentes',
    description: 'Les dernières sessions 1RM réalisées.',
    icon: '🏋️',
    defaultW: 5,
    defaultH: 6,
    minW: 4,
    minH: 4,
  },
}

export const WIDGET_TYPES = Object.keys(WIDGET_REGISTRY) as WidgetType[]
