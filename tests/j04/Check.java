import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

public final class Check {
    public static void main(String[] args) throws IOException {
        var lines = Files.readAllLines(Path.of("cases.csv"));
        if (lines.size() < 2 || !lines.getFirst().equals("phase,spentCents,budgetCents,expected")) {
            throw new IllegalArgumentException("Expected a header and J04 cases in cases.csv");
        }

        var cases = lines.subList(1, lines.size());
        int failed = 0;
        for (String row : cases) {
            if (!row.matches("(guided|independent),[0-9]+,[0-9]+,(true|false)")) {
                throw new IllegalArgumentException("Invalid J04 case: " + row);
            }
            String[] fields = row.split(",");
            int spent = Integer.parseInt(fields[1]);
            int budget = Integer.parseInt(fields[2]);
            boolean expected = Boolean.parseBoolean(fields[3]);
            boolean actual = BudgetAlert.exceeds(spent, budget);
            System.out.printf("%s %s spent=%d budget=%d expected=%b actual=%b%n",
                    actual == expected ? "PASS" : "FAIL", fields[0], spent, budget, expected, actual);
            if (actual != expected) {
                failed++;
            }
        }
        System.out.printf("J04: %d/%d PASS%n", cases.size() - failed, cases.size());
        if (failed > 0) {
            throw new AssertionError("Failures: " + failed);
        }
    }
}
