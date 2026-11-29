import { Button } from "@/components/ui/Button";

type Props = {
  page: number;
  count: number;
  noun: string;
  hasPrevious: boolean;
  hasNext: boolean;
  disabled?: boolean;
  onPageChange: (page: number) => void;
};

export function Pagination({ page, count, noun, hasPrevious, hasNext, disabled, onPageChange }: Props) {
  return (
    <div className="flex items-center justify-between text-sm text-gray-600">
      <span>
        {count} {count === 1 ? noun : `${noun}s`} · page {page}
      </span>
      <div className="space-x-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={!hasPrevious || disabled}
          onClick={() => onPageChange(page - 1)}
        >
          ← Prev
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={!hasNext || disabled}
          onClick={() => onPageChange(page + 1)}
        >
          Next →
        </Button>
      </div>
    </div>
  );
}
