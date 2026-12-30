const { generateRoadmap } = require('./services/aiService');

async function debug() {
  try {
    console.log('Testing generateRoadmap for C...');
    const result = await generateRoadmap({
      targetCareer: 'C',
      skillLevel: 'Beginner',
      weeklyStudyHours: 14
    });
    console.log('Success! Stage count:', result.length);
  } catch (err) {
    console.error('Error caught in debug:', err);
  }
}

debug();
