import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (typeof input !== 'object' || input === null) {
    throw Object.assign(new Error('A valid activity payload is required'), { status: 400 });
  }

  const { userId, teamId, type, minutes } = input as Record<string, unknown>;
  if (
    typeof userId !== 'string'
    || !/^[\da-f]{24}$/i.test(userId)
    || typeof teamId !== 'string'
    || !/^[\da-f]{24}$/i.test(teamId)
    || typeof type !== 'string'
    || type.trim().length === 0
    || typeof minutes !== 'number'
    || !Number.isFinite(minutes)
    || minutes < 1
  ) {
    throw Object.assign(new Error('Valid userId, teamId, type, and minutes are required'), { status: 400 });
  }

  const [user, team] = await Promise.all([
    User.findById(userId).select('_id').lean(),
    Team.findById(teamId).select('_id').lean(),
  ]);
  if (!user || !team) {
    throw Object.assign(new Error('User or team not found'), { status: 404 });
  }

  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (typeof input !== 'object' || input === null) {
    throw Object.assign(new Error('A valid team payload is required'), { status: 400 });
  }

  const { name, mascot, members } = input as Record<string, unknown>;
  if (
    typeof name !== 'string'
    || name.trim().length === 0
    || typeof mascot !== 'string'
    || mascot.trim().length === 0
    || (members !== undefined && (!Array.isArray(members) || !members.every(
      (member) => typeof member === 'string' && /^[\da-f]{24}$/i.test(member),
    )))
  ) {
    throw Object.assign(new Error('A team name, mascot, and valid member IDs are required'), { status: 400 });
  }

  const memberIds = (members ?? []) as string[];
  const foundMembers = await User.find({ _id: { $in: memberIds } }).select('_id').lean();
  const foundIds = new Set(foundMembers.map((member) => member._id.toString()));
  if (memberIds.some((memberId) => !foundIds.has(memberId))) {
    throw Object.assign(new Error('One or more team members were not found'), { status: 404 });
  }

  return Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: [...new Set(memberIds)],
  });
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    {
      $lookup: {
        from: Team.collection.name,
        localField: '_id',
        foreignField: '_id',
        as: 'team',
      },
    },
    { $unwind: '$team' },
    { $sort: { totalPoints: -1, 'team.name': 1 } },
    { $project: { _id: 0, teamName: '$team.name', totalPoints: 1 } },
  ]);
  return totals.map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  const recentActivity = await Activity.findOne({ user: user._id })
    .sort({ occurredAt: -1 })
    .lean();
  const goalWorkouts = await Workout.find({ focus: user.fitnessGoal }).lean();
  if (goalWorkouts.length > 0) {
    const reason = recentActivity
      ? `Matches your ${user.fitnessGoal} goal; your latest activity was ${recentActivity.type}.`
      : `Matches your ${user.fitnessGoal} goal.`;
    return goalWorkouts.map((workout) => ({ ...workout, reason }));
  }

  if (!recentActivity) return [];
  const activityWorkouts = await Workout.find({ focus: recentActivity.type }).lean();
  return activityWorkouts.map((workout) => ({
    ...workout,
    reason: `Matches your recent ${recentActivity.type} activity.`,
  }));
}

export { User };
