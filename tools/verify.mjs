// Full check of the published film: boot, every scene × beat, transitions, network, errors, frame time.
import { execFileSync } from 'node:child_process';
execFileSync('uv', ['run', '--with', 'playwright', '--with', 'pillow', 'python', '-X', 'utf8', 'engine/tools/verify.py', 'docs/index.html', 'verify-out'], { stdio: 'inherit' });
