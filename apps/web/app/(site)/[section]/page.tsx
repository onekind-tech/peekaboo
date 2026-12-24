import { ListScreen } from '@/components/lists/list-screen';
import { LISTS, type ListSection } from '@/lib/lists';

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(LISTS).map((section) => ({ section }));

export default async function Page({ params }: { params: Promise<{ section: ListSection }> }) {
  const { section } = await params;
  return <ListScreen section={section} />;
}
