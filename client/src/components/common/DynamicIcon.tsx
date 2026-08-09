import React from 'react';
import * as LucideIcons from 'lucide-react';

interface DynamicIconProps extends React.SVGProps<SVGSVGElement> {
  name: string | React.ElementType;
  className?: string;
  fallbackName?: string;
}

// Additional alias mappings for icon names used in services/datasets
const iconAliases: Record<string, string> = {
  Merge: 'Combine',
  GitMerge: 'Combine',
  Image: 'ImageIcon',
  Zip: 'Archive',
  Ocr: 'ScanText',
  Document: 'FileText',
  Doc: 'FileText',
  CpuText: 'Cpu',
};

export const DynamicIcon: React.FC<DynamicIconProps> = ({
  name,
  className = 'w-5 h-5',
  fallbackName = 'Sparkles',
  ...props
}) => {
  // If name is already a React Component / ElementType
  if (typeof name === 'function' || (typeof name === 'object' && name !== null)) {
    const Component = name as React.ElementType;
    return <Component className={className} {...props} />;
  }

  if (typeof name !== 'string' || !name) {
    const FallbackComponent = (LucideIcons as Record<string, React.ElementType>)[fallbackName] || LucideIcons.Sparkles;
    return <FallbackComponent className={className} {...props} />;
  }

  // Check direct name or alias
  const resolvedName = iconAliases[name] || name;
  let IconComponent = (LucideIcons as Record<string, React.ElementType>)[resolvedName];

  // Secondary fallback if icon is still missing
  if (!IconComponent) {
    IconComponent = (LucideIcons as Record<string, React.ElementType>)[name] ||
                    (LucideIcons as Record<string, React.ElementType>)[fallbackName] ||
                    LucideIcons.Sparkles;
  }

  return <IconComponent className={className} {...props} />;
};

export default DynamicIcon;
