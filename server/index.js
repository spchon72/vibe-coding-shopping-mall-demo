const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const connectDB = require('./config/database');
require('dotenv').config();

const app = express();

// CORS 설정
const corsOptions = {
  origin: function (origin, callback) {
    // 개발 환경에서는 모든 origin 허용
    if (process.env.NODE_ENV === 'development') {
      return callback(null, true);
    }
    
    // 프로덕션 환경에서는 허용된 origin만 허용
    const allowedOrigins = [
      process.env.CLIENT_URL,
      process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
      // Vercel URL 패턴 허용 (여러 도메인 지원)
      /\.vercel\.app$/,
      /\.vercel\.app:\d+$/, // 포트 포함
    ].filter(Boolean);
    
    // origin이 없거나 허용된 목록에 있으면 허용
    if (!origin) {
      // origin이 없는 요청 (예: Postman, curl 등) 허용
      return callback(null, true);
    }
    
    // 문자열로 직접 매칭
    if (allowedOrigins.some(allowed => {
      if (typeof allowed === 'string') {
        return origin === allowed || origin.startsWith(allowed);
      }
      // 정규식 매칭
      if (allowed instanceof RegExp) {
        return allowed.test(origin);
      }
      return false;
    })) {
      return callback(null, true);
    }
    
    // 디버깅을 위한 로그 (프로덕션에서도 유지)
    console.log('CORS blocked:', {
      origin,
      allowedOrigins: allowedOrigins.filter(a => typeof a === 'string'),
      clientUrl: process.env.CLIENT_URL,
    });
    
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
};

// Middleware
app.use(cors(corsOptions));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// MongoDB 연결
connectDB();

// 기본 라우트
app.get('/', (req, res) => {
  res.json({ message: 'Shopping Mall API Server' });
});

// API 라우트
app.use('/api', require('./routes/index'));

// 에러 핸들링 미들웨어
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? err : {},
  });
});

// 404 핸들링
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
});


