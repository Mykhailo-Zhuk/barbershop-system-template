import { SalonProvider } from '@/lib/store/salon-context';

export default function WorkspaceLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <SalonProvider>{children}</SalonProvider>;
}
