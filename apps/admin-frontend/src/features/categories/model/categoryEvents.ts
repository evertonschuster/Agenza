import { createTopic } from '@/shared/pubsub/createTopic';

export const categoryCreated = createTopic<{ id: string }>();
export const categoryUpdated = createTopic<{ id: string }>();
export const categoryDeleted = createTopic<{ id: string }>();
