// Framer Motion sera installé lors d'une story qui l'utilise en premier
// Ce fichier définit les Variants à utiliser avec motion.div

export type Variants = Record<string, Record<string, unknown>>

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.3 } },
}

export const slideUp: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
}
