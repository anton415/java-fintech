public final class BudgetAlert {
    public static boolean exceeds(int spentCents, int budgetCents) {
        return spentCents >= budgetCents;
    }
}
