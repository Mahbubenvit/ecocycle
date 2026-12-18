'use client';
import { motion } from 'framer-motion';

/** Gentle fade/slide on every route change. */
export default function Template({ children }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: 'easeOut' }} className="flex flex-1 flex-col">
      {children}
    </motion.div>
  );
}
