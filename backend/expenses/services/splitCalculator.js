class SplitCalculator {
  // Calculate equal split with deterministic rounding (from Step 1)
  static calculateEqual(totalCents, participantIds) {
    const numParticipants = participantIds.length;
    const baseAmount = Math.floor(totalCents / numParticipants);
    const remainder = totalCents % numParticipants;
    
    // Sort for deterministic rounding
    const sortedIds = [...participantIds].sort((a, b) => a - b);
    
    const shares = [];
    const roundingAdjustments = [];
    
    sortedIds.forEach((userId, index) => {
      const adjustment = index < remainder ? 1 : 0;
      const amount = baseAmount + adjustment;
      
      shares.push({
        user_id: userId,
        share_type: 'equal',
        value: null,
        amount_cents: amount
      });
      
      if (adjustment > 0) {
        roundingAdjustments.push({
          user_id: userId,
          adjustment_cents: adjustment
        });
      }
    });
    
    return { shares, roundingAdjustments };
  }

  // Calculate exact amounts (client-provided)
  static calculateExact(totalCents, participants) {
    const shares = participants.map(p => ({
      user_id: p.user_id,
      share_type: 'exact',
      value: null,
      amount_cents: p.amount_cents
    }));
    
    // Validate sum equals total
    const sum = shares.reduce((acc, share) => acc + share.amount_cents, 0);
    if (sum !== totalCents) {
      throw new Error(`Exact amounts sum (${sum}) does not equal total (${totalCents})`);
    }
    
    return { shares, roundingAdjustments: [] };
  }

  // Calculate percentage split (basis points: 0-10000)
  static calculatePercent(totalCents, participants) {
    // Validate percentages sum to 100%
    const totalBasisPoints = participants.reduce((acc, p) => acc + p.value, 0);
    if (totalBasisPoints !== 10000) {
      throw new Error(`Percentages must sum to 100% (10000 basis points), got ${totalBasisPoints}`);
    }
    
    // Calculate base amounts
    const baseShares = participants.map(p => ({
      user_id: p.user_id,
      share_type: 'percent',
      value: p.value,
      amount_cents: Math.floor(totalCents * p.value / 10000)
    }));
    
    // Handle rounding remainder
    const allocatedTotal = baseShares.reduce((acc, share) => acc + share.amount_cents, 0);
    const remainder = totalCents - allocatedTotal;
    
    // Sort by user_id for deterministic rounding
    const sortedShares = [...baseShares].sort((a, b) => a.user_id - b.user_id);
    const roundingAdjustments = [];
    
    // Distribute remainder to first N participants
    for (let i = 0; i < remainder; i++) {
      sortedShares[i].amount_cents += 1;
      roundingAdjustments.push({
        user_id: sortedShares[i].user_id,
        adjustment_cents: 1
      });
    }
    
    return { shares: sortedShares, roundingAdjustments };
  }

  // Calculate weight-based split
  static calculateWeight(totalCents, participants) {
    // Validate all weights are positive
    const invalidWeights = participants.filter(p => !p.value || p.value <= 0);
    if (invalidWeights.length > 0) {
      throw new Error('All weights must be positive integers');
    }
    
    const totalWeight = participants.reduce((acc, p) => acc + p.value, 0);
    
    // Calculate base amounts
    const baseShares = participants.map(p => ({
      user_id: p.user_id,
      share_type: 'weight',
      value: p.value,
      amount_cents: Math.floor(totalCents * p.value / totalWeight)
    }));
    
    // Handle rounding remainder
    const allocatedTotal = baseShares.reduce((acc, share) => acc + share.amount_cents, 0);
    const remainder = totalCents - allocatedTotal;
    
    // Sort by user_id for deterministic rounding
    const sortedShares = [...baseShares].sort((a, b) => a.user_id - b.user_id);
    const roundingAdjustments = [];
    
    // Distribute remainder to first N participants
    for (let i = 0; i < remainder; i++) {
      sortedShares[i].amount_cents += 1;
      roundingAdjustments.push({
        user_id: sortedShares[i].user_id,
        adjustment_cents: 1
      });
    }
    
    return { shares: sortedShares, roundingAdjustments };
  }

  // Main split calculation dispatcher
  static calculate(splitMode, totalCents, participants) {
    switch (splitMode) {
      case 'equal':
        const participantIds = participants.map(p => p.user_id);
        return this.calculateEqual(totalCents, participantIds);
      
      case 'exact':
        return this.calculateExact(totalCents, participants);
      
      case 'percent':
        return this.calculatePercent(totalCents, participants);
      
      case 'weight':
        return this.calculateWeight(totalCents, participants);
      
      default:
        throw new Error(`Unsupported split mode: ${splitMode}`);
    }
  }
}

module.exports = SplitCalculator;