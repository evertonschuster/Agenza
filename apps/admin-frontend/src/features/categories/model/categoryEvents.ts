import { createTopic } from '@/shared/pubsub/createTopic';

export const categorySaved = createTopic<{ id: string }>();
