import { NextRequest, NextResponse } from 'next/server';

interface AgentState {
  running: boolean;
  apiUrl: string;
  authToken: string;
  intervalTime: number;
  maxLikes: number;
  likeCount: number;
  intervalId: NodeJS.Timeout | null;
  lastLog: { message: string; type: 'info' | 'success' | 'error' } | null;
  completed: boolean;
}

const agentState: AgentState = {
  running: false,
  apiUrl: '',
  authToken: '',
  intervalTime: 5,
  maxLikes: 50,
  likeCount: 0,
  intervalId: null,
  lastLog: null,
  completed: false,
};

async function likePost(apiUrl: string, authToken: string, postId: string) {
  try {
    const response = await fetch(`${apiUrl}/posts/${postId}/like`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json',
      },
    });

    return response.ok;
  } catch (error) {
    throw error;
  }
}

async function fetchPosts(apiUrl: string, authToken: string) {
  try {
    const response = await fetch(`${apiUrl}/posts/feed`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (response.ok) {
      const data = await response.json();
      return data.posts || data.data || [];
    }
    return [];
  } catch (error) {
    throw error;
  }
}

async function runLikeAgent() {
  if (agentState.likeCount >= agentState.maxLikes) {
    agentState.running = false;
    agentState.completed = true;
    agentState.lastLog = {
      message: `Completed: Reached maximum likes (${agentState.maxLikes})`,
      type: 'success',
    };
    if (agentState.intervalId) {
      clearInterval(agentState.intervalId);
      agentState.intervalId = null;
    }
    return;
  }

  try {
    const posts = await fetchPosts(agentState.apiUrl, agentState.authToken);

    if (!posts || posts.length === 0) {
      agentState.lastLog = {
        message: 'No posts found in feed',
        type: 'info',
      };
      return;
    }

    const randomPost = posts[Math.floor(Math.random() * posts.length)];
    const postId = randomPost.id || randomPost._id || randomPost.postId;

    if (postId) {
      const success = await likePost(agentState.apiUrl, agentState.authToken, postId);

      if (success) {
        agentState.likeCount++;
        agentState.lastLog = {
          message: `Liked post ${postId} (${agentState.likeCount}/${agentState.maxLikes})`,
          type: 'success',
        };
      } else {
        agentState.lastLog = {
          message: `Failed to like post ${postId}`,
          type: 'error',
        };
      }
    }
  } catch (error) {
    agentState.lastLog = {
      message: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      type: 'error',
    };
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, apiUrl, authToken, intervalTime, maxLikes } = body;

    if (action === 'start') {
      if (agentState.running) {
        return NextResponse.json({
          success: false,
          error: 'Agent is already running',
        });
      }

      agentState.running = true;
      agentState.apiUrl = apiUrl;
      agentState.authToken = authToken;
      agentState.intervalTime = intervalTime || 5;
      agentState.maxLikes = maxLikes || 50;
      agentState.likeCount = 0;
      agentState.completed = false;
      agentState.lastLog = null;

      // Run immediately
      runLikeAgent();

      // Set interval
      agentState.intervalId = setInterval(() => {
        runLikeAgent();
      }, agentState.intervalTime * 1000);

      return NextResponse.json({
        success: true,
        message: 'Agent started',
      });
    } else if (action === 'stop') {
      agentState.running = false;
      if (agentState.intervalId) {
        clearInterval(agentState.intervalId);
        agentState.intervalId = null;
      }

      return NextResponse.json({
        success: true,
        message: 'Agent stopped',
      });
    }

    return NextResponse.json({
      success: false,
      error: 'Invalid action',
    });
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action');

  if (action === 'status') {
    return NextResponse.json({
      running: agentState.running,
      likeCount: agentState.likeCount,
      maxLikes: agentState.maxLikes,
      lastLog: agentState.lastLog,
      completed: agentState.completed,
    });
  }

  return NextResponse.json({
    success: false,
    error: 'Invalid action',
  });
}
