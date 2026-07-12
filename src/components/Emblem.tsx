interface EmblemProps {
  className?: string;
}

/**
 * Official state emblem of Tripura.
 */
export function Emblem({ className = 'w-14 h-14' }: EmblemProps) {
  return (
    <img
      src="/Emblem_of_Tripura.svg.png"
      alt="Government of Tripura Emblem"
      className={`${className} object-contain`}
    />
  );
}
