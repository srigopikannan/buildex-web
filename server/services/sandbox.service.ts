import { exec } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR } from '../db/client.js';
import { ProjectRepo } from '../db/repositories/project.repo.js';

export interface SandboxExecutionResult {
  command: string;
  exitCode: number;
  stdout: string;
  stderr: string;
  durationMs: number;
}

export class SandboxService {
  private static instance: SandboxService;
  private sandboxRoot = path.join(DATA_DIR, 'sandboxes');

  private constructor() {
    if (!fs.existsSync(this.sandboxRoot)) {
      fs.mkdirSync(this.sandboxRoot, { recursive: true });
    }
  }

  public static getInstance(): SandboxService {
    if (!SandboxService.instance) {
      SandboxService.instance = new SandboxService();
    }
    return SandboxService.instance;
  }

  public syncProject(projectId: string): string {
    const safeId = path.basename(projectId);
    const projectDir = path.join(this.sandboxRoot, safeId);
    if (!fs.existsSync(projectDir)) {
      fs.mkdirSync(projectDir, { recursive: true });
    }

    const files = ProjectRepo.getFiles(projectId);
    for (const file of files) {
      const normalized = path.normalize(file.path).replace(/^(\.\.(\/|\\|$))+/, '');
      const fullPath = path.join(projectDir, normalized);
      if (!fullPath.startsWith(projectDir)) continue;
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      fs.writeFileSync(fullPath, file.content, 'utf8');
    }

    return projectDir;
  }

  public async runCommand(projectId: string, rawCommand: string): Promise<SandboxExecutionResult> {
    const projectDir = this.syncProject(projectId);
    const trimmed = rawCommand.trim();

    const allowedPrefixes = [
      'node --test',
      'npm test',
      'npm run',
      'node -v',
      'node ',
      'echo ',
      'dir',
      'ls',
      'git status'
    ];
    const allowed = allowedPrefixes.some(p => trimmed.toLowerCase().startsWith(p) || trimmed.toLowerCase() === p.trim());

    if (!allowed || /[;&|`><]/.test(trimmed)) {
      return {
        command: rawCommand,
        exitCode: 1,
        stdout: '',
        stderr: `Command blocked by BUILDEX sandbox policy. Permitted commands: ${allowedPrefixes.join(', ')} (no shell chaining).`,
        durationMs: 2
      };
    }

    const start = Date.now();
    return new Promise((resolve) => {
      exec(
        trimmed,
        { cwd: projectDir, timeout: 15_000, maxBuffer: 1024 * 1024 },
        (error, stdout, stderr) => {
          resolve({
            command: rawCommand,
            exitCode: error ? (typeof error.code === 'number' ? error.code : 1) : 0,
            stdout: stdout || '',
            stderr: stderr || (error ? error.message : ''),
            durationMs: Date.now() - start
          });
        }
      );
    });
  }
}
