-- =============================================
-- 036: Subscriber Infrastructure Tables
-- Anonymous user identification + push tokens + notification preferences + delivery log
-- =============================================

-- public_subscriber: 익명 사용자 식별
CREATE TABLE public_subscriber (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id VARCHAR(255) NOT NULL UNIQUE,
  platform VARCHAR(20) NOT NULL DEFAULT 'unknown'
    CHECK (platform IN ('web','ios','android','unknown')),
  app_version VARCHAR(50),
  locale VARCHAR(10) DEFAULT 'ko',
  timezone VARCHAR(50) DEFAULT 'Asia/Seoul',
  metadata JSONB DEFAULT '{}',
  last_active_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_subscriber_device ON public_subscriber(device_id);
CREATE INDEX idx_subscriber_active ON public_subscriber(last_active_at DESC);

-- public_subscriber_token: 푸시 토큰
CREATE TABLE public_subscriber_token (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscriber_id UUID NOT NULL REFERENCES public_subscriber(id) ON DELETE CASCADE,
  token VARCHAR(500) NOT NULL,
  token_type VARCHAR(20) NOT NULL DEFAULT 'EXPO_PUSH'
    CHECK (token_type IN ('EXPO_PUSH','FCM','APNS','WEB_PUSH')),
  device_name VARCHAR(255),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(subscriber_id, token)
);
CREATE INDEX idx_token_active ON public_subscriber_token(subscriber_id, is_active) WHERE is_active = true;

-- public_subscriber_preference: 알림 구독 설정
CREATE TABLE public_subscriber_preference (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscriber_id UUID NOT NULL REFERENCES public_subscriber(id) ON DELETE CASCADE,
  content_type_code VARCHAR(50) NOT NULL,
  push_enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(subscriber_id, content_type_code)
);
CREATE INDEX idx_pref_push ON public_subscriber_preference(content_type_code, push_enabled)
  WHERE push_enabled = true;

-- notification_delivery_log: 발송 추적
CREATE TABLE notification_delivery_log (
  id BIGSERIAL PRIMARY KEY,
  subscriber_id UUID REFERENCES public_subscriber(id) ON DELETE SET NULL,
  content_id UUID REFERENCES content(id) ON DELETE SET NULL,
  content_type_code VARCHAR(50),
  channel VARCHAR(20) NOT NULL CHECK (channel IN ('PUSH','WEB_PUSH')),
  title VARCHAR(200) NOT NULL,
  body TEXT,
  token_used VARCHAR(500),
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING','SENT','DELIVERED','FAILED','SKIPPED')),
  error_message TEXT,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_delivery_subscriber ON notification_delivery_log(subscriber_id, created_at DESC);
CREATE INDEX idx_delivery_content ON notification_delivery_log(content_id);
CREATE INDEX idx_delivery_status ON notification_delivery_log(status, created_at DESC);
