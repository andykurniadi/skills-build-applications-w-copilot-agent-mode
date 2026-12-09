import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { Activity, Team, User, Workout } from '../src/models/index.js';

const app = createApp();
let mongo: MongoMemoryServer;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
}, 60_000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

beforeEach(async () => {
  await Promise.all([Activity.deleteMany({}), Team.deleteMany({}), User.deleteMany({}), Workout.deleteMany({})]);
});

describe('workout suggestions', () => {
  it('falls back to the latest activity when no workout matches the goal', async () => {
    const team = await Team.create({ name: 'Octocats', mascot: 'Mona' });
    const user = await User.create({ name: 'Mona', email: 'mona@example.com', fitnessGoal: 'mobility' });
    await Activity.create([
      { user: user._id, team: team._id, type: 'run', minutes: 20, points: 20, occurredAt: new Date('2026-01-01') },
      { user: user._id, team: team._id, type: 'strength', minutes: 20, points: 20, occurredAt: new Date('2026-01-02') },
    ]);
    await Workout.create([
      { title: 'Run', focus: 'run', minutes: 20, difficulty: 'easy' },
      { title: 'Strength', focus: 'strength', minutes: 20, difficulty: 'easy' },
    ]);

    const response = await request(app).get('/api/workouts/suggestions/mona%40example.com');
    expect(response.status).toBe(200);
    expect(response.body.suggestions).toHaveLength(1);
    expect(response.body.suggestions[0]).toMatchObject({
      title: 'Strength', focus: 'strength', reason: expect.stringMatching(/recent strength activity/i),
    });
  });

  it('matches the goal without activity and returns no unrelated workouts', async () => {
    await User.create({ name: 'Mona', email: 'mona@example.com', fitnessGoal: 'mobility' });
    await Workout.create({ title: 'Mobility', focus: 'mobility', minutes: 15, difficulty: 'easy' });
    const matched = await request(app).get('/api/workouts/suggestions/mona%40example.com');
    expect(matched.body.suggestions[0]).toMatchObject({
      title: 'Mobility', reason: expect.stringMatching(/mobility.*goal/i),
    });

    await Workout.deleteMany({});
    await Workout.create({ title: 'Run', focus: 'run', minutes: 20, difficulty: 'easy' });
    const unmatched = await request(app).get('/api/workouts/suggestions/mona%40example.com');
    expect(unmatched.status).toBe(200);
    expect(unmatched.body.suggestions).toEqual([]);
  });
});
