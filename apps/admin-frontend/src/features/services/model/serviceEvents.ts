import { createTopic } from '@/shared/pubsub/createTopic';

export const serviceCreated = createTopic<{ id: string }>();
export const serviceUpdated = createTopic<{ id: string }>();
export const serviceDeleted = createTopic<{ id: string }>();
