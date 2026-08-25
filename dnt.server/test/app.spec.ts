import { describe, expect, it } from 'vitest';
import { AppController } from '../src/app.controller.js';

describe('AppController', () => {
  it('reports the server shell as ready', () => {
    expect(new AppController().index()).toEqual({ service: 'dnt.server', status: 'ready' });
  });
});
