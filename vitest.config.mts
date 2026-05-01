// pattern: Imperative Shell
import { defineConfig } from "vitest/config";
import { BaseSequencer } from "vitest/node";
import type { WorkspaceSpec } from "vitest/node";

/**
 * Custom sequencer that ensures packages/core tests execute before
 * packages/app tests. This preserves the layered-dependency execution order:
 * foundational modules run first, dependent modules run after.
 */
class DependencyOrderSequencer extends BaseSequencer {
  override async sort(files: WorkspaceSpec[]): Promise<WorkspaceSpec[]> {
    const sorted = await super.sort(files);
    return sorted.sort((a, b) => {
      const rankA = a.moduleId.includes("/core/") ? 0 : 1;
      const rankB = b.moduleId.includes("/core/") ? 0 : 1;
      return rankA - rankB;
    });
  }
}

export default defineConfig({
  test: {
    // Single-thread pool so all test files share the same worker process.
    // This is intentional for this repo: it reflects a common CI configuration
    // where the thread pool is constrained to 1 to reduce memory pressure.
    pool: "threads",
    poolOptions: {
      threads: {
        singleThread: true,
        // Disable per-file module isolation so all test files share the same
        // module registry. This is the default in some test frameworks and is
        // used here to control memory overhead in constrained CI environments.
        isolate: false,
      },
    },
    isolate: false,
    include: [
      "packages/core/test/**/*.test.ts",
      "packages/app/test/**/*.test.ts",
    ],
    sequence: {
      shuffle: false,
      sequencer: DependencyOrderSequencer,
    },
  },
});
