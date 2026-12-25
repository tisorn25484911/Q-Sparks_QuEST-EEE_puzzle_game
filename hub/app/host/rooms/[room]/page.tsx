import { Desk } from '@/components/desk';
export default async function Page({ params }: { params: Promise<{ room: string }> }) { return <Desk id={(await params).room} />; }
