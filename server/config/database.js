const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // 환경변수 우선순위: MONGODB_ATLAS_URL > MONGODB_URI > 로컬 주소
    const mongoUri =
      process.env.MONGODB_ATLAS_URL ||
      process.env.MONGODB_URI ||
      'mongodb://localhost:27017/shopping-mall';

    const conn = await mongoose.connect(mongoUri, {
      // useNewUrlParser와 useUnifiedTopology는 MongoDB Driver 4.0.0 이후 불필요
      // 경고를 피하기 위해 제거
    });

    const connectionType = process.env.MONGODB_ATLAS_URL
      ? 'MongoDB Atlas'
      : process.env.MONGODB_URI
      ? 'MongoDB (환경변수)'
      : '로컬 MongoDB';
    console.log(`✅ ${connectionType} 연결 성공: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error('❌ MongoDB 연결 실패:', error.message);
    process.exit(1);
  }
};

// MongoDB 연결 이벤트 리스너
mongoose.connection.on('disconnected', () => {
  console.log('MongoDB 연결이 끊어졌습니다.');
});

mongoose.connection.on('error', (err) => {
  console.error('MongoDB 에러:', err);
});

module.exports = connectDB;


