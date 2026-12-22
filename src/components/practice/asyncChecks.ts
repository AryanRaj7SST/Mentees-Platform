import type { Check } from './checks';

const parallel = (fn: string): Check[] => [
  [
    'Start both tasks and return results in input order',
    `
    let secondStarted = false;
    const values = await ${fn}([
      async () => { await wait(45); return secondStarted ? 'first' : 'started too late'; },
      async () => { secondStarted = true; return 'second'; }
    ]);
    return Array.isArray(values) && values.length === 2 && values[0] === 'first' && values[1] === 'second';
  `,
  ],
  [
    'Reject when a task fails',
    `return rejects(() => ${fn}([async () => 1, async () => { throw new Error('offline'); }]));`,
  ],
];
const sequential = (fn: string): Check[] => [
  [
    'Wait for each task before starting the next',
    `
    let ready = false;
    const values = await ${fn}([
      async () => { await wait(35); ready = true; return 4; },
      async () => ready ? 7 : 0
    ]);
    return Array.isArray(values) && values.length === 2 && values[0] === 4 && values[1] === 7;
  `,
  ],
  [
    'Handle an empty list',
    `const values = await ${fn}([]); return Array.isArray(values) && values.length === 0;`,
  ],
];
const fastest = (fn: string): Check[] => [
  [
    'Return the first result, even when it is last in the list',
    `
    return await ${fn}([wait(90).then(() => 'slow'), wait(25).then(() => 'fast')]) === 'fast';
  `,
  ],
  [
    'Reject when the first response fails',
    `
    return rejects(() => ${fn}([wait(65).then(() => 'late'), Promise.reject('offline')]));
  `,
  ],
];
const settled = (fn: string): Check[] => [
  [
    'Report success and failure in input order',
    `
    const reason = new Error('not available');
    const results = await ${fn}([wait(35).then(() => 42), Promise.reject(reason)]);
    return results.length === 2 && results[0].status === 'fulfilled' && results[0].value === 42 &&
      results[1].status === 'rejected' && results[1].reason === reason;
  `,
  ],
  [
    'Report all failed jobs',
    `
    const results = await ${fn}([Promise.reject('a'), Promise.reject('b')]);
    return results.length === 2 && results.every(result => result.status === 'rejected');
  `,
  ],
];
const fulfilled = (fn: string): Check[] => [
  [
    'Skip failures and prefer the first success',
    `
    return await ${fn}([Promise.reject('offline'), wait(70).then(() => 'slow'), wait(20).then(() => 'backup')]) === 'backup';
  `,
  ],
  [
    'Reject when every option fails',
    `return rejects(() => ${fn}([Promise.reject('one'), Promise.reject('two')]));`,
  ],
];

export const asyncChecks: Record<number, Check[]> = {
  1: [
    [
      'Deliver a valid email asynchronously',
      "return callbackResult(cb => sendEmail('test@mail.com', cb), 800, (err, value) => !err && value?.email === 'test@mail.com' && value.sent === true);",
    ],
    ['Report an invalid email', 'return callbackResult(cb => sendEmail(123, cb), 0, err => Boolean(err));'],
  ],
  2: [
    [
      'Log the user message after the requested delay',
      "return logsAfter(() => scheduleAlert('Memory pressure', 80), 'log', /Memory pressure/, 80);",
    ],
    [
      'Report a negative delay',
      "return logsAfter(() => scheduleAlert('Invalid alert', -100), 'error', /./, 0);",
    ],
  ],
  3: [
    [
      'Resolve to a string of six digits',
      "const result = generateOTP(6); return typeof result?.then === 'function' && /^\\d{6}$/.test(await result) && typeof await result === 'string';",
    ],
    ['Reject a different length', 'return rejects(() => generateOTP(4));'],
  ],
  4: [
    [
      'Resolve a file upload after a delay',
      "const start = performance.now(); const value = await uploadFile('notes.txt'); return value === 'Upload successful' && performance.now() - start >= 4;",
    ],
    ['Reject a missing file', 'return rejects(() => uploadFile());'],
  ],
  5: [
    [
      'Complete the notification workflow in order',
      'return /user notified.*logged.*archived/i.test(await runNotificationFlow());',
    ],
    [
      'Pass the message through independently',
      "return /sample.*logged.*archived/i.test(await archiveAction(await logAction('sample')));",
    ],
  ],
  6: [
    [
      'Return the requested product',
      "const value = await fetchProduct(17); return value?.id === 17 && typeof value === 'object';",
    ],
    [
      'Reject zero and negative product IDs',
      'return await rejects(() => fetchProduct(0)) && await rejects(() => fetchProduct(-4));',
    ],
  ],
  7: [
    [
      'Retry one failure and return the new result',
      "let calls = 0; const value = await retryOnce(async () => { if (++calls === 1) throw Error('temporary'); return 42; }); return calls === 2 && value === 42;",
    ],
    [
      'Stop after two failures',
      "let calls = 0; const failed = await rejects(() => retryOnce(async () => { calls++; throw Error('offline'); })); return failed && calls === 2;",
    ],
    [
      'Do not retry a success',
      'let calls = 0; const value = await retryOnce(async () => ++calls); return calls === 1 && value === 1;',
    ],
  ],
  8: [
    [
      'Pass through a timely result',
      "return await withTimeout(wait(30).then(() => 'ready'), 180) === 'ready';",
    ],
    [
      'Reject before a slow operation resolves',
      'let finished = false; const slow = wait(180).then(() => { finished = true; }); return await rejects(() => withTimeout(slow, 30)) && !finished;',
    ],
  ],
  9: parallel('loadDashboard'),
  10: fastest('fastestService'),
  11: settled('generateReport'),
  12: fulfilled('recoverFromBackup'),
  13: sequential('runSequential'),
  14: parallel('fetchAll'),
  15: [
    [
      'Return a successful result unchanged',
      'const object = { ready: true }; return await safeExecute(async () => object) === object;',
    ],
    [
      'Recover from a rejected operation',
      "return await safeExecute(async () => { throw Error('offline'); }) === 'Operation failed';",
    ],
  ],
  16: [
    [
      'Confirm a positive order ID after a second',
      "return callbackResult(cb => confirmOrder(35, cb), 1000, (err, value) => !err && value?.orderId === 35 && value.status === 'confirmed');",
    ],
    [
      'Report a nonpositive order ID',
      'return callbackResult(cb => confirmOrder(0, cb), 0, err => Boolean(err));',
    ],
  ],
  17: [
    [
      'Use seconds and identify the active user',
      "return logsAfter(() => autoLogout('Learner', 1), 'log', /Learner.*log/i, 1000);",
    ],
    [
      'Report a timeout below one second',
      "return logsAfter(() => autoLogout('Learner', 0), 'error', /./, 0);",
    ],
  ],
  18: [
    ['Approve a positive amount', "return await validatePayment(26.5) === 'Payment Approved';"],
    [
      'Reject zero and nonnumeric amounts',
      "return await rejects(() => validatePayment(0)) && await rejects(() => validatePayment('26'));",
    ],
  ],
  19: [
    [
      'Send the welcome email and then create the profile',
      'return /welcome email sent.*profile created/i.test(await runRegistrationFlow());',
    ],
    [
      'Pass data through the registration steps',
      "const id = await registerUser(); const welcome = await sendWelcomeEmail(id); const profile = await createProfile(welcome); return id != null && typeof welcome === 'string' && /welcome/i.test(welcome) && /profile created/i.test(profile);",
    ],
  ],
  20: [
    [
      'Return a settings object',
      'const value = await fetchSettings(12); return Boolean(value && typeof value === "object" && !Array.isArray(value));',
    ],
    [
      'Reject invalid user IDs',
      'return await rejects(() => fetchSettings(0)) && await rejects(() => fetchSettings(-1));',
    ],
  ],
  21: sequential('uploadSequentially'),
  22: parallel('sendAllEmails'),
  23: fastest('getLocation'),
  24: settled('monitorJobs'),
  25: fulfilled('useService'),
  26: [
    [
      'Wait a second before retrying',
      "let calls = 0; const start = performance.now(); const value = await retryWithDelay(async () => { if (++calls === 1) throw Error('temporary'); return performance.now() - start; }); return calls === 2 && value >= 975;",
    ],
    [
      'Do not retry success',
      'let calls = 0; const value = await retryWithDelay(async () => ++calls); return calls === 1 && value === 1;',
    ],
  ],
  27: [
    [
      'Wait at least 500 ms between consecutive starts',
      'const starts = []; const task = async () => { starts.push(performance.now()); }; await rateLimitedCalls([task, task, task]); return starts.length === 3 && starts[1] - starts[0] >= 475 && starts[2] - starts[1] >= 475;',
    ],
    [
      'Wait for each call to finish',
      'let done = false; let overlapped = false; await rateLimitedCalls([async () => { await wait(620); done = true; }, async () => { overlapped = !done; }]); return done && !overlapped;',
    ],
  ],
  28: [
    [
      'Run after the specified delay',
      'let calls = 0; createCancelableTask(() => calls++, 80); await wait(35); if (calls !== 0) return false; await wait(90); return calls === 1;',
    ],
    [
      'Cancel a scheduled call',
      'let calls = 0; const cancel = createCancelableTask(() => calls++, 60); cancel(); await wait(100); return calls === 0;',
    ],
  ],
  29: [
    [
      'Finish all tasks before reporting shutdown',
      "const events = []; const out = await gracefulShutdown([async () => { await wait(45); events.push('first'); }, async () => events.push('second')]); return events.includes('first') && events.includes('second') && /shutdown complete/i.test(out);",
    ],
    [
      'Allow shutdown when there are no tasks',
      'return /shutdown complete/i.test(await gracefulShutdown([]));',
    ],
  ],
  30: [
    [
      'Run setup and cleanup in order around concurrent main tasks',
      `
      const steps = [];
      const results = await orchestrate(
        [async () => { await wait(30); steps.push('setup1'); }, async () => steps.push('setup2')],
        [async () => { steps.push('main1'); await wait(40); steps.push('done1'); return 'a'; },
         async () => { steps.push('main2'); return 'b'; }],
        [async () => { await wait(20); steps.push('cleanup1'); }, async () => steps.push('cleanup2')]
      );
      const at = step => steps.indexOf(step);
      return results?.join(',') === 'a,b' && steps.length === 7 &&
        at('setup1') < at('setup2') && at('setup2') < Math.min(at('main1'), at('main2')) &&
        at('main2') < at('done1') && at('done1') < at('cleanup1') && at('cleanup1') < at('cleanup2');
    `,
    ],
    [
      'Support empty phases',
      'const result = await orchestrate([], [], []); return Array.isArray(result) && result.length === 0;',
    ],
  ],
};
