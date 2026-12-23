import type { CollaboratorMatch, Profile } from '@/types/database';

/**
 * Semantic concept clusters so the keyword fallback can connect related research terms
 * even when researchers use different terminology (e.g., Aspect-Based Sentiment Analysis
 * <-> NLP, multilingual machine learning, transformer models, data annotation).
 */
const CONCEPT_CLUSTERS: Record<string, string[]> = {
  nlp: [
    'aspect-based sentiment analysis',
    'sentiment',
    'natural language processing',
    'nlp',
    'multilingual',
    'transformer',
    'bert',
    'llm',
    'data annotation',
    'corpus',
    'computational linguistics',
    'text classification',
    'ner',
    'translation',
  ],
  vision: [
    'computer vision',
    'medical imaging',
    'image segmentation',
    'object detection',
    'cnn',
    'vit',
    'radiology',
    'fundus',
    'mri',
    'multimodal',
  ],
  privacy_security: [
    'federated learning',
    'differential privacy',
    'cybersecurity',
    'cryptography',
    'adversarial',
    'network security',
    'privacy-preserving',
    'zero-knowledge',
    'quantum cryptography',
  ],
  edge_robotics: [
    'edge ai',
    'tinyml',
    'embedded',
    'iot',
    'quantization',
    'tensorflow lite',
    'esp32',
    'microcontroller',
    'robotics',
    'ros2',
    'slam',
    'autonomous',
    'drone',
  ],
  bio_science: [
    'bioinformatics',
    'genomics',
    'drug discovery',
    'computational biology',
    'bioconductor',
    'protein',
    'molecular',
  ],
};

export function buildProfileEmbeddingText(profile: Profile): string {
  const interests = (profile.interests ?? []).map((i) => i.name).join(', ');
  const skills = (profile.skills ?? []).map((s) => s.name).join(', ');
  return [
    `Role: ${profile.role}`,
    profile.specialization ? `Specialization: ${profile.specialization}` : '',
    profile.department?.name ? `Department: ${profile.department.name}` : '',
    interests ? `Research Interests: ${interests}` : '',
    skills ? `Technical Skills: ${skills}` : '',
    profile.bio ? `Biography: ${profile.bio}` : '',
    profile.research_experience
      ? `Research Experience: ${profile.research_experience}`
      : '',
    profile.ongoing_projects_summary
      ? `Ongoing Projects: ${profile.ongoing_projects_summary}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function tokenizeAndExpand(text: string): Set<string> {
  const lower = text.toLowerCase();
  const tokens = new Set(
    lower
      .split(/[^a-z0-9+#.-]+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2)
  );

  // Expand with semantic concept cluster tags
  for (const [clusterKey, phrases] of Object.entries(CONCEPT_CLUSTERS)) {
    const matched = phrases.some((phrase) => lower.includes(phrase));
    if (matched) {
      tokens.add(`cluster:${clusterKey}`);
      phrases.forEach((p) => tokens.add(p));
    }
  }

  return tokens;
}

export function computeKeywordMatch(
  currentUser: Profile,
  candidate: Profile
): CollaboratorMatch {
  const currentText = buildProfileEmbeddingText(currentUser);
  const candidateText = buildProfileEmbeddingText(candidate);

  const currentTokens = tokenizeAndExpand(currentText);
  const candidateTokens = tokenizeAndExpand(candidateText);

  let intersectionCount = 0;
  for (const token of currentTokens) {
    if (candidateTokens.has(token)) {
      intersectionCount += 1;
    }
  }

  const unionSize = new Set([...currentTokens, ...candidateTokens]).size || 1;
  const jaccard = intersectionCount / unionSize;

  const currentInterests = new Set(
    (currentUser.interests ?? []).map((i) => i.name)
  );
  const candidateInterests = (candidate.interests ?? []).map((i) => i.name);
  const sharedInterests = candidateInterests.filter((i) =>
    currentInterests.has(i)
  );

  const currentSkills = new Set((currentUser.skills ?? []).map((s) => s.name));
  const candidateSkills = (candidate.skills ?? []).map((s) => s.name);
  const complementarySkills = candidateSkills.filter(
    (s) => !currentSkills.has(s)
  );

  let score = Math.round(Math.min(0.95, jaccard * 2.2) * 100);
  if (sharedInterests.length > 0) {
    score = Math.min(98, score + sharedInterests.length * 8);
  }
  if (complementarySkills.length > 0) {
    score = Math.min(98, score + Math.min(12, complementarySkills.length * 4));
  }
  if (candidate.availability_status === 'available' || candidate.availability_status === 'open_to_mentoring') {
    score = Math.min(99, score + 5);
  }
  score = Math.max(score, sharedInterests.length > 0 ? 52 : 25);

  const reasons: string[] = [];
  if (sharedInterests.length > 0) {
    reasons.push(`Shared focus in ${sharedInterests.slice(0, 3).join(', ')}`);
  } else if (jaccard > 0.12) {
    reasons.push('Related research terminology and adjacent domain concepts');
  }
  if (complementarySkills.length > 0) {
    reasons.push(
      `Brings complementary skills: ${complementarySkills.slice(0, 3).join(', ')}`
    );
  }
  if (
    candidate.campus?.name &&
    currentUser.campus?.name &&
    candidate.campus.name !== currentUser.campus.name
  ) {
    reasons.push(
      `Cross-campus collaboration opportunity (${candidate.campus.name})`
    );
  }
  if (
    candidate.availability_status === 'available' ||
    candidate.availability_status === 'open_to_mentoring'
  ) {
    reasons.push('Currently available for new research collaborations');
  }
  if (reasons.length === 0) {
    reasons.push('Active Amrita researcher with overlapping academic profile');
  }

  return {
    profile: candidate,
    matchScore: score,
    mode: 'keyword_fallback',
    sharedInterests,
    complementarySkills: complementarySkills.slice(0, 5),
    reasons,
  };
}

/**
 * Generates an OpenAI embedding if OPENAI_API_KEY is configured.
 * Returns null if unavailable so caller seamlessly uses keyword fallback.
 */
export async function generateOpenAIEmbedding(
  text: string
): Promise<number[] | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'text-embedding-3-small',
        input: text.slice(0, 8000),
      }),
    });

    if (!res.ok) return null;
    const data = await res.json();
    const embedding = data?.data?.[0]?.embedding;
    return Array.isArray(embedding) ? embedding : null;
  } catch {
    return null;
  }
}

export function buildSemanticMatchFromSimilarity(
  currentUser: Profile,
  candidate: Profile,
  similarity: number
): CollaboratorMatch {
  const base = computeKeywordMatch(currentUser, candidate);
  const semanticScore = Math.max(
    1,
    Math.min(99, Math.round(similarity * 100))
  );
  const reasons = [
    `High semantic similarity (${semanticScore}%) across research abstracts and interests`,
    ...base.reasons.filter(
      (r) => !r.startsWith('Related research terminology')
    ),
  ];

  return {
    profile: candidate,
    matchScore: semanticScore,
    mode: 'semantic_pgvector',
    sharedInterests: base.sharedInterests,
    complementarySkills: base.complementarySkills,
    reasons: reasons.slice(0, 4),
  };
}
