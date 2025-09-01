const expenseRoutes = require('./routes/expenseRoutes');

const createExpenseRouter = () => {
  return expenseRoutes;
};

module.exports = {
  createExpenseRouter
};