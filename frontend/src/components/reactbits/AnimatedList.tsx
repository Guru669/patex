import { type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface AnimatedListProps<T> {
  items: T[];
  renderItem: (item: T, index: number) => ReactNode;
  keyExtractor: (item: T, index: number) => string;
  className?: string;
}

export function AnimatedList<T>({
  items,
  renderItem,
  keyExtractor,
  className
}: AnimatedListProps<T>) {
  return (
    <div className={cn('space-y-2', className)}>
      {items.map((item, idx) => (
        <motion.div
          key={keyExtractor(item, idx)}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, delay: Math.min(idx * 0.03, 0.24), ease: 'easeOut' }}
        >
          {renderItem(item, idx)}
        </motion.div>
      ))}
    </div>
  );
}
