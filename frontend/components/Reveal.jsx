'use client';
import { motion } from 'framer-motion';

export default function Reveal({ children, delay = 0, y = 24, className, as = 'div' }) {
  const Comp = motion[as] || motion.div;
  return (
    <Comp initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.5, delay }} className={className}>
      {children}
    </Comp>
  );
}
