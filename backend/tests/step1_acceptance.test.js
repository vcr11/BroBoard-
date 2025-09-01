// Step 1 Acceptance Tests
// Run with: npm test -- --testPathPattern=step1_acceptance

const request = require('supertest');
const app = require('../server');

describe('Step 1 - Ledger System Acceptance Tests', () => {
  let authToken;
  let userId;
  let groupId;
  let user2Id, user3Id;
  
  beforeAll(async () => {
    // Setup test users and authentication
    // This assumes you have test user creation logic
  });

  describe('1. Create group and add members', () => {
    test('should create group and add two members', async () => {
      // Create group
      const groupResponse = await request(app)
        .post('/api/expense-groups')
        .set('Authorization', `Bearer ${authToken}`)
        .set('Idempotency-Key', 'test-group-1')
        .send({
          name: 'Test Group',
          base_currency: 'USD'
        });
      
      expect(groupResponse.status).toBe(201);
      expect(groupResponse.body.group.name).toBe('Test Group');
      groupId = groupResponse.body.group.id;
      
      // Add members
      const membersResponse = await request(app)
        .post(`/api/expense-groups/${groupId}/members`)
        .set('Authorization', `Bearer ${authToken}`)
        .set('Idempotency-Key', 'test-members-1')
        .send({
          user_ids: [user2Id, user3Id]
        });
      
      expect(membersResponse.status).toBe(200);
      expect(membersResponse.body.added_count).toBe(2);
      
      // Verify group has 3 members
      const groupDetails = await request(app)
        .get(`/api/expense-groups/${groupId}`)
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(groupDetails.body.members.length).toBe(3);
    });
  });

  describe('2. Create equal expense', () => {
    test('should create expense with proper equal split and ledger entries', async () => {
      const expenseResponse = await request(app)
        .post(`/api/expense-groups/${groupId}/expenses`)
        .set('Authorization', `Bearer ${authToken}`)
        .set('Idempotency-Key', 'test-expense-1')
        .send({
          description: 'Test Dinner',
          total_amount_cents: 1000,
          paid_by: userId,
          participants: [userId, user2Id, user3Id]
        });
      
      expect(expenseResponse.status).toBe(201);
      
      const { expense, shares, rounding_adjustments, balances_after } = expenseResponse.body;
      
      // Verify shares: 334/333/333 with +1 adjustment to first member
      expect(shares).toHaveLength(3);
      expect(shares[0].amount_cents).toBe(334);
      expect(shares[1].amount_cents).toBe(333);
      expect(shares[2].amount_cents).toBe(333);
      
      // Verify rounding adjustment
      expect(rounding_adjustments).toHaveLength(1);
      expect(rounding_adjustments[0].adjustment_cents).toBe(1);
      
      // Verify balances: A +666, B -333, C -333
      const userABalance = balances_after.find(b => b.user_id === userId);
      const userBBalance = balances_after.find(b => b.user_id === user2Id);
      const userCBalance = balances_after.find(b => b.user_id === user3Id);
      
      expect(userABalance.net_cents).toBe(666);
      expect(userBBalance.net_cents).toBe(-333);
      expect(userCBalance.net_cents).toBe(-333);
      
      // Verify activity was recorded
      const activityResponse = await request(app)
        .get(`/api/expense-groups/${groupId}/activity`)
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(activityResponse.body.activities[0].verb).toBe('expense_created');
    });
  });

  describe('3. Idempotency replay', () => {
    test('should return same response for duplicate request', async () => {
      const response1 = await request(app)
        .post(`/api/expense-groups/${groupId}/expenses`)
        .set('Authorization', `Bearer ${authToken}`)
        .set('Idempotency-Key', 'test-idempotent-1')
        .send({
          description: 'Idempotent Test',
          total_amount_cents: 500,
          paid_by: userId,
          participants: [userId, user2Id]
        });
      
      const response2 = await request(app)
        .post(`/api/expense-groups/${groupId}/expenses`)
        .set('Authorization', `Bearer ${authToken}`)
        .set('Idempotency-Key', 'test-idempotent-1')
        .send({
          description: 'Idempotent Test',
          total_amount_cents: 500,
          paid_by: userId,
          participants: [userId, user2Id]
        });
      
      expect(response1.status).toBe(201);
      expect(response2.status).toBe(200);
      expect(response1.body.expense.id).toBe(response2.body.expense.id);
      expect(response1.body.request_id).toBe(response2.body.request_id);
    });
  });

  describe('4. Delete expense', () => {
    test('should soft delete expense and revert balances', async () => {
      // Get initial balances
      const initialBalances = await request(app)
        .get(`/api/expense-groups/${groupId}/balances`)
        .set('Authorization', `Bearer ${authToken}`);
      
      // Create expense to delete
      const expenseResponse = await request(app)
        .post(`/api/expense-groups/${groupId}/expenses`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          description: 'To Delete',
          total_amount_cents: 300,
          paid_by: userId,
          participants: [userId, user2Id]
        });
      
      const expenseId = expenseResponse.body.expense.id;
      
      // Delete expense
      const deleteResponse = await request(app)
        .post(`/api/expense-groups/${groupId}/expenses/${expenseId}:delete`)
        .set('Authorization', `Bearer ${authToken}`)
        .set('Idempotency-Key', 'test-delete-1');
      
      expect(deleteResponse.status).toBe(200);
      expect(deleteResponse.body.deleted).toBe(true);
      
      // Verify balances reverted
      const finalBalances = await request(app)
        .get(`/api/expense-groups/${groupId}/balances`)
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(finalBalances.body.overall).toEqual(initialBalances.body.overall);
      
      // Verify activity recorded
      const activityResponse = await request(app)
        .get(`/api/expense-groups/${groupId}/activity`)
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(activityResponse.body.activities[0].verb).toBe('expense_deleted');
    });
  });

  describe('5. Permissions', () => {
    test('should reject non-member access', async () => {
      // This would need a different user token
      const response = await request(app)
        .get(`/api/expense-groups/${groupId}`)
        .set('Authorization', `Bearer ${nonMemberToken}`);
      
      expect(response.status).toBe(403);
      expect(response.body.error.type).toBe('permission_error');
    });
    
    test('should reject adding non-member as participant', async () => {
      const response = await request(app)
        .post(`/api/expense-groups/${groupId}/expenses`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          description: 'Invalid Participant',
          total_amount_cents: 100,
          paid_by: userId,
          participants: [userId, 999999] // Non-existent user
        });
      
      expect(response.status).toBe(400);
      expect(response.body.error.type).toBe('validation_error');
    });
  });

  describe('6. Cross-group isolation', () => {
    test('should isolate expenses between groups', async () => {
      // Create second group
      const group2Response = await request(app)
        .post('/api/expense-groups')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Group 2',
          base_currency: 'USD'
        });
      
      const group2Id = group2Response.body.group.id;
      
      // Add member to group 2
      await request(app)
        .post(`/api/expense-groups/${group2Id}/members`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ user_ids: [user2Id] });
      
      // Create expense in group 2
      await request(app)
        .post(`/api/expense-groups/${group2Id}/expenses`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          description: 'Group 2 Expense',
          total_amount_cents: 200,
          paid_by: userId,
          participants: [userId, user2Id]
        });
      
      // Verify group 1 balances unchanged
      const group1Balances = await request(app)
        .get(`/api/expense-groups/${groupId}/balances`)
        .set('Authorization', `Bearer ${authToken}`);
      
      const group2Balances = await request(app)
        .get(`/api/expense-groups/${group2Id}/balances`)
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(group1Balances.body.overall).not.toEqual(group2Balances.body.overall);
    });
  });

  describe('7. Validation', () => {
    test('should reject negative amounts', async () => {
      const response = await request(app)
        .post(`/api/expense-groups/${groupId}/expenses`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          description: 'Invalid Amount',
          total_amount_cents: -100,
          paid_by: userId,
          participants: [userId]
        });
      
      expect(response.status).toBe(400);
      expect(response.body.error.type).toBe('validation_error');
    });
    
    test('should reject zero amounts', async () => {
      const response = await request(app)
        .post(`/api/expense-groups/${groupId}/expenses`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          description: 'Zero Amount',
          total_amount_cents: 0,
          paid_by: userId,
          participants: [userId]
        });
      
      expect(response.status).toBe(400);
      expect(response.body.error.type).toBe('validation_error');
    });
  });
});