'use client'

import { useState, useEffect } from 'react'
import { ArrowUpRight } from 'lucide-react'

const IMAGES = [
  {
    src: 'https://images.unsplash.com/photo-1581122584612-713f89daa8eb?q=80&w=1288&auto=format&fit=crop',
    alt: 'Kinésithérapeute en séance',
  },
  {
    src: 'https://images.unsplash.com/photo-1609113160023-4e31f3765fd7?q=80&w=2940&auto=format&fit=crop',
    alt: 'Cabinet de kinésithérapie',
  },
  {
    src: 'https://images.unsplash.com/photo-1706353399656-210cca727a33?q=80&w=2940&auto=format&fit=crop',
    alt: 'Rééducation fonctionnelle',
  },
  {
    src: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&q=80',
    alt: 'Kinésithérapeute en consultation',
  },
]

const INTERVAL_MS = 5000

export function AuthSidePanel() {
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % IMAGES.length)
    }, INTERVAL_MS)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="relative h-full w-full bg-gray-900 [clip-path:inset(0_round_12rem_0_12rem_0)]">
      {/* Carousel images */}
      {IMAGES.map((image, index) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={image.src}
          src={image.src}
          alt={image.alt}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
            index === current ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}
      <div className="absolute inset-0 bg-black/35" />

      {/* Top-right logo mark */}
      <div className="absolute right-8 top-8">
        <img src="/brand/kenimi_logo_white.svg" alt="Kenimi" className="h-8 w-auto" />
      </div>

      {/* Bottom content */}
      <div className="absolute bottom-12 left-12 right-12 text-white pr-5">
        <h2 className="mb-4 text-4xl font-semibold leading-tight">
          Simplifiez votre cabinet,<br />libérez votre pratique.
        </h2>
        <p className="mb-8 max-w-lg text-lg text-white/85">
          Kenimi est le logiciel de gestion pensé pour les kinésithérapeutes libéraux.
          Agenda, dossiers patients, facturation — tout au même endroit.
        </p>

        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex gap-3">
            <div className="flex max-w-[190px] items-start gap-3 rounded-xl border border-white/20 bg-white/10 p-3 backdrop-blur-md">
              <span className="mt-0.5 text-base">🇫🇷</span>
              <p className="text-xs leading-snug">
                Conçu pour les 73 000 kinés libéraux en France
              </p>
            </div>
            <div className="flex max-w-[190px] items-start gap-3 rounded-xl border border-white/20 bg-white/10 p-3 backdrop-blur-md">
              <span className="mt-0.5 text-base">🔒</span>
              <p className="text-xs leading-snug">
                100 % conforme RGPD, hébergement données de santé
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6">
            {/* Dot indicators */}
            <div className="flex items-center gap-1.5">
              {IMAGES.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrent(index)}
                  aria-label={`Image ${index + 1}`}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    index === current ? 'w-6 bg-white' : 'w-1.5 bg-white/40 hover:bg-white/70'
                  }`}
                />
              ))}
            </div>

            <a
              href="/about"
              className="flex items-center gap-1.5 text-sm font-medium text-white/80 transition-colors hover:text-white hover:underline"
            >
              En savoir plus
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
