import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface BlurTextProps {
  text: string;
  className?: string;
}

export function BlurText({ text, className }: BlurTextProps) {
  return (
    <motion.span
      initial={{ opacity: 0, filter: 'blur(4px)' }}
      animate={{ opacity: 1, filter: 'blur(0px)' }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className={cn('inline-block', className)}
    >
      {text}
    </motion.span>
  );
}
