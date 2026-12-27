'use client';
import { PageHead } from '@/components/ui';
import { Wishlist } from '@/components/Wishlist';

export default function Desejos() {
  return <div className="stack"><PageHead title="Lista de desejos" sub="O que você quer comprar, separado por lista, com preço e quanto já guardou" /><Wishlist /></div>;
}
