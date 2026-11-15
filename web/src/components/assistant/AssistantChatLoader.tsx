'use client';

import dynamic from 'next/dynamic';

const AssistantChat = dynamic(
  () => import('@/components/assistant/AssistantChat').then((m) => m.AssistantChat),
  {
    ssr: false,
  },
);

export { AssistantChat };
