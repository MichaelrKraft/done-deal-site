// Lets node:test import route handlers that use the "@/..." tsconfig alias.
import { register } from 'node:module';

register('./alias-loader.mjs', import.meta.url);
