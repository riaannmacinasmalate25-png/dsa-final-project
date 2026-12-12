interface MobileStatTileProps {
  title: string;
  value: string;
  caption?: string;
  /** Background color class of the selected group. */
  bg: string;
  /** large = the wider tile with the bigger number. */
  large?: boolean;
}

/** Colored number tile under the donut (Figma Rectangle 147 / 148). */
export function MobileStatTile({ title, value, caption, bg, large = false }: MobileStatTileProps) {
  return (
    <div className={`flex h-26.25 flex-col items-center justify-center font-bold text-white ${large ? 'flex-[195]' : 'flex-[166]'} ${bg}`}>
      <span className="m-type-label uppercase">{title}</span>
      <span className="m-type-kpi-value">{value}</span>
      {caption && <span className="m-type-caption">{caption}</span>}
    </div>
  );
}
