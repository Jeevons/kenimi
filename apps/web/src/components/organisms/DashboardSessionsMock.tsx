'use client'

import { useState } from 'react'
import { ChevronUp, ChevronDown, Dumbbell, User, Calendar, TrendingUp } from 'lucide-react'

const MOCK_SESSIONS = [
  {
    id: '1',
    patient: 'Jean Dupont',
    exercise: 'Squat',
    oneRepMax: '145 kg',
    mode: 'Test unique',
    date: 'Lun. 24 mars · il y a 6j',
    color: 'bg-[#007AFF]/10',
    iconColor: 'text-[#007AFF]',
    dotColor: 'bg-[#007AFF]',
    tags: ['Mode simple', 'Membres inf.'],
    note: 'Bonne amplitude conservée, tempo régulier. Progression notable par rapport à la dernière session.',
  },
  {
    id: '2',
    patient: 'Marie Martin',
    exercise: 'Développé couché',
    oneRepMax: '72 kg',
    mode: 'Tests multiples',
    date: 'Mer. 26 mars · il y a 4j',
    color: 'bg-violet-100',
    iconColor: 'text-violet-500',
    dotColor: 'bg-violet-400',
    tags: ['Mode multiple', 'Membres sup.'],
    note: 'R² = 0.96 — régression linéaire excellente. 1RM extrapolé par régression.',
  },
  {
    id: '3',
    patient: 'Pierre Leblanc',
    exercise: 'Soulevé de terre',
    oneRepMax: '198 kg',
    mode: 'Test unique',
    date: 'Jeu. 27 mars · il y a 3j',
    color: 'bg-emerald-100',
    iconColor: 'text-emerald-500',
    dotColor: 'bg-emerald-400',
    tags: ['Mode simple', 'Chaîne post.'],
    note: 'Record personnel estimé. Progression de +12 kg sur ce mois.',
  },
]

export function DashboardSessionsMock() {
  const [expandedId, setExpandedId] = useState<string>('1')

  return (
    <div className="space-y-3">
      {MOCK_SESSIONS.map((session) => {
        const isExpanded = expandedId === session.id

        if (isExpanded) {
          return (
            <div key={session.id} className="bg-white border border-gray-100 rounded-[1.75rem] p-5 shadow-sm">
              <div className="flex gap-4">
                {/* Icon */}
                <div className={`w-12 h-12 ${session.color} rounded-2xl flex items-center justify-center flex-shrink-0`}>
                  <Dumbbell className={`w-5 h-5 ${session.iconColor}`} />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-2 flex-wrap">
                    <h4 className="font-bold text-gray-900">{session.exercise}</h4>
                    <span className="bg-gray-900 text-white text-[10px] px-2 py-0.5 rounded font-medium">
                      {session.oneRepMax}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 mt-1">
                    <User className="w-3 h-3 text-gray-400" />
                    <p className="text-xs text-gray-400 font-medium">{session.patient}</p>
                  </div>

                  <div className="flex gap-2 mt-3 flex-wrap">
                    {session.tags.map((tag) => (
                      <span key={tag} className="bg-gray-100 text-[10px] px-2.5 py-1 rounded-full text-gray-500 font-medium">
                        {tag}
                      </span>
                    ))}
                  </div>

                  <p className="text-[11px] text-gray-400 mt-3 leading-relaxed">{session.note}</p>

                  <div className="flex items-center gap-4 mt-3 text-[11px] text-gray-400">
                    <span className="flex items-center gap-1">
                      <TrendingUp className="w-3 h-3" />
                      {session.mode}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {session.date}
                    </span>
                  </div>
                </div>

                {/* Collapse button */}
                <button
                  onClick={() => setExpandedId('')}
                  className="p-1.5 bg-gray-100 rounded-full self-start flex-shrink-0"
                >
                  <ChevronUp className="w-4 h-4 text-gray-500" />
                </button>
              </div>
            </div>
          )
        }

        return (
          <div
            key={session.id}
            className="bg-white border border-gray-100 rounded-[1.75rem] p-4 flex items-center justify-between cursor-pointer hover:bg-white/80 transition-colors"
            onClick={() => setExpandedId(session.id)}
          >
            <div className="flex items-center gap-4">
              <div className={`w-11 h-11 ${session.color} rounded-2xl flex items-center justify-center flex-shrink-0`}>
                <Dumbbell className={`w-4 h-4 ${session.iconColor}`} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-gray-700 text-sm">{session.exercise}</h4>
                  <span className="bg-gray-200 text-gray-500 text-[10px] px-2 py-0.5 rounded font-medium">
                    {session.oneRepMax}
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5">{session.patient} · {session.date}</p>
              </div>
            </div>
            <button className="p-1.5 bg-gray-100 rounded-full flex-shrink-0">
              <ChevronDown className="w-4 h-4 text-gray-400" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
