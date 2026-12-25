import { BarRow, type BarRowProps } from '@/components/stats/bar-row';
import { Text } from '@/components/ui/text';

interface DataRowProps extends Pick<BarRowProps, 'label' | 'icon' | 'bar' | 'onPick'> {
  value: string;
  detail: string;
}

export const DataRow = ({ value, detail, ...bar }: DataRowProps) => (
  <BarRow {...bar} className="desk:h-[34px]">
    <Text className="relative w-14 text-right font-semibold">{value}</Text>
    <Text tone="muted" className="relative w-14 text-right">
      {detail}
    </Text>
  </BarRow>
);
