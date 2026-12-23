import type { ReactNode } from 'react';
import '../style.css';
export const metadata={title:'Estoque Evolv',description:'Gestão interna de estoque'};
export default function RootLayout({children}:{children:ReactNode}){return <html lang="pt-BR"><body>{children}</body></html>}
