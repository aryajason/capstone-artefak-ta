'use client';

import { useParams } from 'next/navigation';
import { ArtifactDetailView } from '../../../components/ArtifactDetailView';

export default function PublicArtifactDetailPage() {
  const params = useParams<{ id: string }>();
  return <ArtifactDetailView id={params.id} />;
}