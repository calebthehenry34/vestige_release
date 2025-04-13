import postService from '../src/services/postService';
import { describe, it, expect } from '@jest/globals';

describe('PostService', () => {
  it('should create a text post with valid title and body', async () => {
    const testPost = {
      title: 'Test Post Title',
      body: 'This is a test post with a long body that should be truncated for the title', 
      hashtags: ['test'],
      mentions: []
    };

    const result = await postService.createTextPost(testPost);
    
    expect(result).toBeDefined();
    expect(result.content.type).toBe('text');
    if (result.content.type === 'text') {
      expect(result.content.title).toBe('This is a test post with a long body that should be truncated for the title'.substring(0, 100));y
      expect(result.content.body).toBe(testPost.body);
    }
  });
});
