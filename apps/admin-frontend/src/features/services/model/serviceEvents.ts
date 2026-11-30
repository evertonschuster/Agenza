import { createTopic } from '@/shared/pubsub/createTopic';

export const serviceCreated = createTopic<{ id: string }>();
