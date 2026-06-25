/* ============================================================
   작업공간 (Workspace) - 메인 스크립트
   PROJECT_GUIDELINES.md 기준: 순수 Vanilla JS만 사용
   ============================================================ */

/**
 * 페이지가 완전히 로드된 뒤에 모든 코드를 실행합니다.
 * 이 안에 앞으로 모든 위젯 기능들이 추가될 예정입니다.
 */
document.addEventListener('DOMContentLoaded', function () {

  console.log('✦ 작업공간 대시보드 로드 완료');

  // ─────────────────────────────────────────
  // 2단계: 시계 & 날짜 위젯
  // ─────────────────────────────────────────

  /**
   * [시계 위젯]
   * 매 초마다 현재 시각(KST)과 날짜를 화면에 표시합니다.
   * KST = 한국 표준시 (UTC+9)
   */

  // 화면에서 숫자가 표시될 요소들을 미리 가져옵니다
  const elAmpm = document.getElementById('clock-ampm');   // 오전/오후
  const elHhmm = document.getElementById('clock-hhmm');   // 시:분
  const elDate = document.getElementById('clock-date');   // 날짜
  const elCalendar = document.getElementById('clock-calendar'); // 미니 달력 영역 추가

  // 요일 이름 배열 (0=일요일 ~ 6=토요일)
  const DAY_NAMES = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

  // 달력이 매초 다시 그려지는 것을 막기 위해 마지막 렌더링한 날짜(일)를 저장합니다.
  let lastCalendarDay = null;

  /**
   * 숫자가 한 자리일 때 앞에 0을 붙여주는 함수
   * 예: 9 → "09", 12 → "12"
   */
  function pad(n) {
    return String(n).padStart(2, '0');
  }

  /**
   * 동적으로 이번 달 미니 달력을 그려주는 함수
   */
  function renderMiniCalendar(now) {
    const today = now.getDate();
    // 이미 오늘 날짜 기준으로 달력을 그렸다면 성능 최적화를 위해 생략합니다.
    if (lastCalendarDay === today) return;
    lastCalendarDay = today;

    const year = now.getFullYear();
    const month = now.getMonth(); // 0 ~ 11

    // 이번 달 첫날의 요일 인덱스와 이번 달의 총 일수 구하기
    const firstDayIdx = new Date(year, month, 1).getDay(); // 0=일 ~ 6=토
    const totalDays   = new Date(year, month + 1, 0).getDate();

    let html = '';

    // 달력 연도.월 헤더 (예: 2026.06)
    html += `<div class="cal-title">${year}.${pad(month + 1)}</div>`;

    // 요일 표시 행 (일 ~ 토)
    html += '<div class="cal-week-row">';
    const weekLabels = ['일', '월', '화', '수', '목', '금', '토'];
    weekLabels.forEach(function (label, idx) {
      const dayClass = idx === 0 ? 'sun' : (idx === 6 ? 'sat' : '');
      html += `<span class="cal-label ${dayClass}">${label}</span>`;
    });
    html += '</div>';

    // 날짜 그리드
    html += '<div class="cal-days-grid">';

    // 첫째 날 이전의 빈 칸 채우기
    for (let i = 0; i < firstDayIdx; i++) {
      html += '<span class="cal-day empty"></span>';
    }

    // 1일부터 말일까지 숫자 기입
    for (let day = 1; day <= totalDays; day++) {
      const isToday = day === today ? 'today' : '';

      // 토/일요일 색상 지정을 위해 요일 인덱스 연산
      const currentDayIdx = new Date(year, month, day).getDay();
      const dayOfWeekClass = currentDayIdx === 0 ? 'sun' : (currentDayIdx === 6 ? 'sat' : '');

      html += `<span class="cal-day ${isToday} ${dayOfWeekClass}">${day}</span>`;
    }

    html += '</div>';

    elCalendar.innerHTML = html;
  }

  /**
   * 시계를 현재 시각으로 업데이트하는 함수
   * 1초마다 자동으로 호출됩니다
   */
  function updateClock() {
    // 현재 시각을 KST(한국 시간)로 가져옵니다
    const now = new Date();

    const hours24 = now.getHours();    // 0~23 형식의 시간
    const minutes = now.getMinutes();  // 0~59 분

    // 오전/오후 결정 (12시 기준)
    const isAm  = hours24 < 12;
    const ampm  = isAm ? '오전' : '오후';

    // 12시간제로 변환 (0시 → 12시, 13시 → 1시)
    const hours12 = hours24 % 12 || 12;

    // 날짜 정보 가져오기
    const year    = now.getFullYear();
    const month   = now.getMonth() + 1;  // getMonth()는 0부터 시작하므로 +1
    const date    = now.getDate();
    const dayName = DAY_NAMES[now.getDay()];

    // 화면의 각 요소에 값을 넣어줍니다
    elAmpm.textContent = ampm;
    elHhmm.textContent = `${pad(hours12)}:${pad(minutes)}`;
    elDate.textContent = `${year}년 ${month}월 ${date}일 ${dayName}`;

    // 미니 달력 동적 렌더링 호출
    renderMiniCalendar(now);
  }

  // 페이지가 열리자마자 즉시 한 번 실행 (처음에 "00:00"이 보이지 않도록)
  updateClock();

  // 그 후 1초(1000밀리초)마다 계속 반복 실행
  setInterval(updateClock, 1000);


  // ─────────────────────────────────────────
  // [오늘의 날씨 위젯]
  // ─────────────────────────────────────────

  const elWeather = document.getElementById('clock-weather');
  const WEATHER_CACHE_KEY = 'workspace_weather_cache';
  const WEATHER_CONFIG_KEY = 'workspace_weather_config';
  const CACHE_DURATION = 30 * 60 * 1000; // 30분 (밀리초 단위)

  // [교육용 주석] 사용자가 제공해주신 기본 날씨 API Key와 기본 도시(서울)를 상수로 정의합니다.
  // 이 기본값을 통해 사용자가 매번 별도로 설정하지 않아도 날씨 위젯이 즉시 로드될 수 있습니다.
  const DEFAULT_API_KEY = 'fdbf3d6c590f041a3862ef213f93e2a9';
  const DEFAULT_CITY = 'Seoul';

  // 날씨 상태 코드별 이모티콘 매핑 객체
  const WEATHER_EMOJIS = {
    'Clear': '☀️',
    'Clouds': '☁️',
    'Rain': '🌧️',
    'Drizzle': '🌦️',
    'Thunderstorm': '⛈️',
    'Snow': '❄️',
    'Mist': '🌫️',
    'Smoke': '🌫️',
    'Haze': '🌫️',
    'Dust': '🌫️',
    'Fog': '🌫️',
    'Sand': '🌫️',
    'Ash': '🌫️',
    'Squall': '🌫️',
    'Tornado': '🌪️'
  };

  /**
   * 날씨 상태 코드에 따른 감성 이모티콘을 반환하는 함수
   */
  function getWeatherEmoji(mainCondition) {
    return WEATHER_EMOJIS[mainCondition] || '🌈';
  }

  /**
   * 날씨 위젯을 초기화하고 캐시 및 설정 데이터를 확인하는 함수
   */
  function initWeather() {
    let config = JSON.parse(localStorage.getItem(WEATHER_CONFIG_KEY));
    const cache = JSON.parse(localStorage.getItem(WEATHER_CACHE_KEY));
    const now = Date.now();

    // [교육용 주석] 로컬 스토리지에 설정이 없거나 API Key가 저장되지 않은 상태라면,
    // 코드 내부에 등록한 기본 API Key와 기본 도시명으로 초기 설정을 로컬 스토리지에 저장합니다.
    if (!config || !config.apiKey) {
      config = { 
        apiKey: DEFAULT_API_KEY, 
        city: config?.city || DEFAULT_CITY 
      };
      localStorage.setItem(WEATHER_CONFIG_KEY, JSON.stringify(config));
    }

    if (cache && cache.timestamp && (now - cache.timestamp < CACHE_DURATION)) {
      // 2. 캐시 데이터가 존재하고 30분 이내라면 캐시 정보로 즉시 화면을 그립니다.
      renderWeather(cache);
    } else {
      // 3. 캐시가 만료되었거나 없다면 API를 새로 호출합니다.
      fetchWeatherData(config.apiKey, config.city);
    }
  }

  // [교육용 주석] 한글로 도시명을 입력했을 때 OpenWeatherMap API가 인식할 수 있도록
  // 주요 한국 도시의 한글 이름을 영문 표기로 자동 변환해주는 매핑 객체입니다.
  const KOREAN_CITY_MAP = {
    '서울': 'Seoul', '서울시': 'Seoul',
    '인천': 'Incheon', '인천시': 'Incheon',
    '부산': 'Busan', '부산시': 'Busan',
    '대구': 'Daegu', '대구시': 'Daegu',
    '대전': 'Daejeon', '대전시': 'Daejeon',
    '광주': 'Gwangju', '광주시': 'Gwangju',
    '울산': 'Ulsan', '울산시': 'Ulsan',
    '수원': 'Suwon', '수원시': 'Suwon',
    '창원': 'Changwon', '창원시': 'Changwon',
    '성남': 'Seongnam', '성남시': 'Seongnam',
    '고양': 'Goyang', '고양시': 'Goyang',
    '용인': 'Yongin', '용인시': 'Yongin',
    '부천': 'Bucheon', '부천시': 'Bucheon',
    '청주': 'Cheongju', '청주시': 'Cheongju',
    '안산': 'Ansan', '안산시': 'Ansan',
    '전주': 'Jeonju', '전주시': 'Jeonju',
    '천안': 'Cheonan', '천안시': 'Cheonan',
    '남양주': 'Namyangju', '남양주시': 'Namyangju',
    '제주': 'Jeju', '제주도': 'Jeju', '제주시': 'Jeju'
  };

  /**
   * 실제 OpenWeatherMap API를 호출하는 함수 (Fetch API)
   */
  async function fetchWeatherData(apiKey, city) {
    // 만약 로딩 중 상태를 표시하고 싶다면 안내 문구를 띄웁니다.
    const container = document.querySelector('.weather-status-msg');
    if (container) {
      container.textContent = '불러오는 중...';
      container.classList.remove('error');
    }

    // [교육용 주석] 입력받은 도시명 좌우 공백을 제거하고, 한글 도시명인 경우 매핑 맵을 통해 영문 도시명으로 변환합니다.
    const trimmedCity = city.trim();
    const mappedCity = KOREAN_CITY_MAP[trimmedCity] || trimmedCity;

    const encodedCity = encodeURIComponent(mappedCity);
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodedCity}&appid=${apiKey}&units=metric&lang=kr`;

    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`날씨 정보를 가져오지 못했습니다. (코드: ${response.status})`);
      }
      
      const data = await response.json();
      
      // 기온 및 설명, 대표 날씨 상태 추출
      const temp = data.main.temp.toFixed(1); // 소수점 한 자리까지
      const condition = data.weather[0].main;
      
      // [교육용 주석] OpenWeatherMap API에서 한국어 번역 시 생성되는 어색한 날씨 표현인 "온흐림"을 직관적이고 자연스러운 "흐림"으로 변경하여 보여줍니다.
      let description = data.weather[0].description;
      if (description === '온흐림') {
        description = '흐림';
      }
      
      const cityName = data.name; // API가 반환해준 공식 도시 이름
      
      const weatherData = {
        temp: temp,
        condition: condition,
        description: description,
        city: cityName,
        icon: getWeatherEmoji(condition),
        timestamp: Date.now()
      };
      
      // 로컬 스토리지에 캐시 데이터 저장
      localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(weatherData));
      
      // 화면에 날씨 렌더링
      renderWeather(weatherData);
    } catch (error) {
      console.error('날씨 조회 오류:', error);
      // API Key가 잘못되었거나 활성화 전일 수 있으므로 에러를 시각적으로 처리합니다.
      renderWeatherConfigForm(true, error.message);
    }
  }

  /**
   * 날씨 정보를 기반으로 위젯 UI를 그리는 함수
   */
  function renderWeather(data) {
    const timeAgo = Math.round((Date.now() - data.timestamp) / 60000);
    const updatedText = timeAgo <= 0 ? '방금 전' : `${timeAgo}분 전`;

    elWeather.innerHTML = `
      <div class="weather-info">
        <div class="weather-city">
          <span>📍</span>
          <span>${data.city}</span>
        </div>
        <div class="weather-temp-row">
          <span class="weather-icon">${data.icon}</span>
          <span class="weather-temp">${data.temp}°C</span>
        </div>
        <div class="weather-desc">${data.description}</div>
        <div class="weather-meta-row">
          <span class="weather-updated">${updatedText} 갱신</span>
          <button class="btn-weather-gear" id="btn-weather-gear" title="날씨 지역 설정">⚙️</button>
        </div>
      </div>
    `;

    // 톱니바퀴 설정 버튼 이벤트 연결
    document.getElementById('btn-weather-gear').addEventListener('click', function () {
      renderWeatherConfigForm();
    });
  }

  /**
   * 날씨 설정을 입력받는 미니 폼을 그리는 함수
   */
  function renderWeatherConfigForm(isError = false, errorMsg = '') {
    const config = JSON.parse(localStorage.getItem(WEATHER_CONFIG_KEY)) || { apiKey: '', city: 'Seoul' };
    
    elWeather.innerHTML = `
      <div class="weather-config-form">
        <div class="weather-config-title">🌤️ 날씨 API 설정</div>
        <input 
          type="password" 
          id="weather-api-key" 
          class="weather-config-input" 
          placeholder="OpenWeather API Key" 
          value="${config.apiKey}" 
        />
        <input 
          type="text" 
          id="weather-city-input" 
          class="weather-config-input" 
          placeholder="도시명 (예: Seoul, Incheon)" 
          value="${config.city}" 
        />
        <div class="weather-config-buttons">
          <button class="btn-weather-save" id="btn-weather-save">저장</button>
          <button class="btn-weather-cancel" id="btn-weather-cancel">취소</button>
        </div>
        <div class="weather-status-msg ${isError ? 'error' : ''}">
          ${isError ? '키 활성화 대기(1시간) 또는 오타 확인' : 'API Key와 도시명을 넣어주세요'}
        </div>
      </div>
    `;

    // 저장 버튼 이벤트 연결
    document.getElementById('btn-weather-save').addEventListener('click', function () {
      const apiKey = document.getElementById('weather-api-key').value.trim();
      const city = document.getElementById('weather-city-input').value.trim();

      // [교육용 주석] 사용자가 API Key 입력을 비운 채 저장하려 할 경우,
      // 에러를 내지 않고 사전에 정의된 기본 API Key(DEFAULT_API_KEY)로 자동 대체하여 처리합니다.
      let finalApiKey = apiKey;
      if (!finalApiKey) {
        finalApiKey = DEFAULT_API_KEY;
      }

      if (!city) {
        const msg = document.querySelector('.weather-status-msg');
        msg.textContent = '도시명을 입력해주세요!';
        msg.classList.add('error');
        return;
      }

      // 설정값 로컬 스토리지 저장
      const newConfig = { apiKey: finalApiKey, city: city };
      localStorage.setItem(WEATHER_CONFIG_KEY, JSON.stringify(newConfig));

      // 저장 후 캐시를 초기화하고 API를 호출합니다.
      localStorage.removeItem(WEATHER_CACHE_KEY);
      fetchWeatherData(finalApiKey, city);
    });

    // 취소 버튼 이벤트 연결
    document.getElementById('btn-weather-cancel').addEventListener('click', function () {
      const cache = JSON.parse(localStorage.getItem(WEATHER_CACHE_KEY));
      const config = JSON.parse(localStorage.getItem(WEATHER_CONFIG_KEY));
      
      // 이미 저장된 캐시 정보와 설정이 유효하다면 설정 창을 닫고 날씨 화면으로 돌아갑니다.
      if (cache && config && config.apiKey) {
        renderWeather(cache);
      } else {
        // 없다면 알림을 띄웁니다.
        const msg = document.querySelector('.weather-status-msg');
        msg.textContent = '설정된 날씨 정보가 없습니다.';
        msg.classList.add('error');
      }
    });
  }

  // 날씨 위젯 초기화 실행
  initWeather();


  // ─────────────────────────────────────────
  // 3단계: 스톱워치 위젯
  // ─────────────────────────────────────────

  /**
   * [스톱워치 위젯]
   * 시작 버튼을 누르면 시간이 올라가고,
   * 다시 누르면(정지) 멈추고,
   * 초기화 버튼을 누르면 00:00.00으로 돌아갑니다.
   */

  // 스톱워치에 필요한 변수들
  let swInterval   = null;    // 반복 실행 타이머 ID (나중에 멈출 때 필요)
  let swRunning    = false;   // 현재 실행 중인지 여부
  let swStartTime  = 0;       // 시작한 시각의 타임스탬프
  let swElapsed    = 0;       // 정지 전까지 누적된 시간(밀리초)

  // 스톱워치 화면 요소 가져오기
  const swDisplay  = document.getElementById('sw-display');
  const swBtnStart = document.getElementById('sw-btn-start');
  const swBtnReset = document.getElementById('sw-btn-reset');

  /**
   * 밀리초를 "분:초.센티초" 형식으로 변환하는 함수
   * 예: 65430ms → "01:05.43"
   */
  function formatStopwatch(ms) {
    const totalSeconds  = Math.floor(ms / 1000);
    const minutes       = Math.floor(totalSeconds / 60);
    const seconds       = totalSeconds % 60;
    const centiseconds  = Math.floor((ms % 1000) / 10);
    return `${pad(minutes)}:${pad(seconds)}<span class="timer-ms">.${pad(centiseconds)}</span>`;
  }

  /**
   * 스톱워치 화면을 현재 경과 시간으로 업데이트
   */
  function updateStopwatch() {
    const now     = Date.now();
    const elapsed = swElapsed + (now - swStartTime);
    swDisplay.innerHTML = formatStopwatch(elapsed);
  }

  // [시작/정지 버튼] 클릭 이벤트
  swBtnStart.addEventListener('click', function () {
    if (!swRunning) {
      // ▶ 시작: 현재 시각을 기록하고, 10ms마다 화면 업데이트
      swStartTime = Date.now();
      swInterval  = setInterval(updateStopwatch, 10);
      swRunning   = true;
      swBtnStart.textContent = '정지';
      swBtnStart.classList.add('is-running');   // 버튼 빨간색으로
    } else {
      // ⏸ 정지: 반복 실행을 멈추고, 경과 시간 누적
      clearInterval(swInterval);
      swElapsed += Date.now() - swStartTime;
      swRunning  = false;
      swBtnStart.textContent = '시작';
      swBtnStart.classList.remove('is-running'); // 버튼 원래 색으로
    }
  });

  // [초기화 버튼] 클릭 이벤트
  swBtnReset.addEventListener('click', function () {
    clearInterval(swInterval);             // 타이머 멈추기
    swRunning  = false;
    swElapsed  = 0;
    swDisplay.innerHTML = '00:00<span class="timer-ms">.00</span>';
    swBtnStart.textContent = '시작';
    swBtnStart.classList.remove('is-running');
  });


  // ─────────────────────────────────────────
  // 3단계: 포모도로 타이머 위젯
  // ─────────────────────────────────────────

  /**
   * [포모도로 타이머 위젯]
   * 집중 25분 → 자동으로 휴식 5분으로 전환 → 반복
   * 시작/정지/초기화 버튼으로 조작합니다.
   */

  // 포모도로 설정값 (초 단위)
  const POMO_FOCUS_TIME = 25 * 60;   // 집중: 25분 = 1500초
  const POMO_BREAK_TIME =  5 * 60;   // 휴식:  5분 =  300초

  // 포모도로 상태 변수들
  let pomoInterval  = null;     // 반복 실행 타이머 ID
  let pomoRunning   = false;    // 실행 중 여부
  let pomoIsBreak   = false;    // false=집중, true=휴식
  let pomoRemaining = POMO_FOCUS_TIME;  // 남은 시간(초)
  let pomoRound     = 1;        // 현재 몇 회차인지

  // 포모도로 화면 요소 가져오기
  const pomoDisplay  = document.getElementById('pomo-display');
  const pomoBadge    = document.getElementById('pomo-badge');
  const pomoRoundEl  = document.getElementById('pomo-round');
  const pomoBtnStart = document.getElementById('pomo-btn-start');
  const pomoBtnReset = document.getElementById('pomo-btn-reset');

  /**
   * 초를 "분:초" 형식으로 변환
   * 예: 90초 → "01:30"
   */
  function formatPomodoro(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${pad(m)}:${pad(s)}`;
  }

  /**
   * 포모도로 화면(뱃지, 숫자 색상, 시간)을 현재 상태에 맞게 업데이트
   */
  function renderPomodoro() {
    pomoDisplay.textContent = formatPomodoro(pomoRemaining);

    if (pomoIsBreak) {
      // 휴식 모드 표시
      pomoBadge.textContent = '☕ 휴식 시간';
      pomoBadge.className   = 'pomo-mode-badge pomo-break';
      pomoDisplay.classList.add('is-break');
    } else {
      // 집중 모드 표시
      pomoBadge.textContent = '🎯 집중 시간';
      pomoBadge.className   = 'pomo-mode-badge pomo-focus';
      pomoDisplay.classList.remove('is-break');
    }

    pomoRoundEl.textContent = `${pomoRound}회차`;
  }

  /**
   * 1초마다 호출되어 카운트다운 진행
   */
  function tickPomodoro() {
    pomoRemaining--;

    if (pomoRemaining <= 0) {
      // 시간이 다 됐을 때: 모드 전환
      if (!pomoIsBreak) {
        // 집중 → 휴식으로 전환
        pomoIsBreak   = true;
        pomoRemaining = POMO_BREAK_TIME;
      } else {
        // 휴식 → 집중으로 전환 (회차 +1)
        pomoIsBreak   = false;
        pomoRemaining = POMO_FOCUS_TIME;
        pomoRound++;
      }
    }

    renderPomodoro();
  }

  // [시작/정지 버튼] 클릭 이벤트
  pomoBtnStart.addEventListener('click', function () {
    if (!pomoRunning) {
      // ▶ 시작
      pomoInterval = setInterval(tickPomodoro, 1000);
      pomoRunning  = true;
      pomoBtnStart.textContent = '정지';
      pomoBtnStart.classList.add('is-running');
    } else {
      // ⏸ 정지
      clearInterval(pomoInterval);
      pomoRunning  = false;
      pomoBtnStart.textContent = '시작';
      pomoBtnStart.classList.remove('is-running');
    }
  });

  // [초기화 버튼] 클릭 이벤트
  pomoBtnReset.addEventListener('click', function () {
    clearInterval(pomoInterval);
    pomoRunning   = false;
    pomoIsBreak   = false;
    pomoRemaining = POMO_FOCUS_TIME;
    pomoRound     = 1;
    pomoBtnStart.textContent = '시작';
    pomoBtnStart.classList.remove('is-running');
    renderPomodoro();  // 화면 초기 상태로 복원
  });

  // 페이지 로드 시 포모도로 초기 화면 그리기
  renderPomodoro();



  // ─────────────────────────────────────────
  // 4단계: 메모장 위젯
  // ─────────────────────────────────────────

  /**
   * [메모장 위젯]
   * 글자를 입력하는 즉시 Local Storage에 자동 저장됩니다.
   * 새로고침해도 내용이 그대로 유지됩니다.
   */

  const memoTextarea  = document.getElementById('memo-textarea');
  const memoCharcount = document.getElementById('memo-charcount');
  const memoSaved     = document.getElementById('memo-saved');
  let memoSavedTimer  = null;  // "자동 저장됨" 문구를 잠시 후 숨기기 위한 타이머

  // 페이지 로드 시 저장된 메모 불러오기
  memoTextarea.value = localStorage.getItem('workspace_memo') || '';
  memoCharcount.textContent = memoTextarea.value.length + '자';

  // 글자를 입력할 때마다 실행
  memoTextarea.addEventListener('input', function () {
    const text = memoTextarea.value;

    // Local Storage에 저장
    localStorage.setItem('workspace_memo', text);

    // 글자 수 업데이트
    memoCharcount.textContent = text.length + '자';

    // "✓ 자동 저장됨" 문구 잠깐 표시 후 숨기기
    memoSaved.classList.add('show');
    clearTimeout(memoSavedTimer);
    memoSavedTimer = setTimeout(function () {
      memoSaved.classList.remove('show');
    }, 1500);
  });


  // ─────────────────────────────────────────
  // 5단계: To-do List 위젯
  // ─────────────────────────────────────────

  /**
   * [To-do List 위젯]
   * 할 일을 추가/완료/삭제할 수 있습니다.
   * 모든 데이터는 Local Storage에 저장됩니다.
   */

  const todoList       = document.getElementById('todo-list');
  const todoInput      = document.getElementById('todo-input');
  const todoAddBtn     = document.getElementById('todo-add-btn');
  const todoProgressBar  = document.getElementById('todo-progress-bar');
  const todoProgressText = document.getElementById('todo-progress-text');
  const todoCleanupBtn   = document.getElementById('todo-cleanup-btn'); // 완료 청소 버튼

  // 할 일 데이터 배열 (Local Storage에서 불러옴)
  let todos = JSON.parse(localStorage.getItem('workspace_todos') || '[]');

  /**
   * 완료율 바와 텍스트를 현재 데이터 기준으로 업데이트 (퍼센트% 추가 표기)
   */
  function updateTodoProgress() {
    const total = todos.length;
    const done  = todos.filter(function (t) { return t.done; }).length;
    const pct   = total === 0 ? 0 : Math.round((done / total) * 100);
    todoProgressBar.style.width  = pct + '%';
    todoProgressText.textContent = `${done} / ${total} 완료 (${pct}%)`;
  }

  /**
   * Local Storage에 현재 todos 배열을 저장
   */
  function saveTodos() {
    localStorage.setItem('workspace_todos', JSON.stringify(todos));
  }

  /**
   * 할 일 목록 정렬: 완료되지 않은 일이 위로, 완료된 일이 아래로 정렬됨
   */
  function sortTodos() {
    todos.sort(function (a, b) {
      if (a.done === b.done) return 0;
      return a.done ? 1 : -1; // done이 true(완료)인 것이 뒤로(1) 밀려납니다.
    });
  }

  /**
   * 화면의 할 일 목록을 todos 배열 기준으로 새로 그리기
   */
  function renderTodos() {
    todoList.innerHTML = '';  // 기존 화면 초기화

    todos.forEach(function (todo, index) {
      // li 요소 생성
      const li = document.createElement('li');
      li.className = 'todo-item' + (todo.done ? ' done' : '');

      li.innerHTML = `
        <div class="todo-checkbox">${todo.done ? '✓' : ''}</div>
        <span class="todo-item-text">${todo.text}</span>
        <button class="todo-delete-btn" data-index="${index}" title="삭제">✕</button>
      `;

      // 체크박스 또는 텍스트 클릭 → 완료 토글 + 정렬 + 저장 + 화면 새로고침
      li.querySelector('.todo-checkbox').addEventListener('click', function () {
        todos[index].done = !todos[index].done;
        sortTodos(); // 체크 상태가 변했으므로 완료된 것을 아래로 정렬
        saveTodos();
        renderTodos();
        updateTodoProgress();
      });

      li.querySelector('.todo-item-text').addEventListener('click', function () {
        todos[index].done = !todos[index].done;
        sortTodos(); // 체크 상태가 변했으므로 완료된 것을 아래로 정렬
        saveTodos();
        renderTodos();
        updateTodoProgress();
      });

      // 삭제 버튼 클릭
      li.querySelector('.todo-delete-btn').addEventListener('click', function (e) {
        e.stopPropagation();  // 클릭이 li까지 전파되지 않도록
        todos.splice(index, 1);
        saveTodos();
        renderTodos();
        updateTodoProgress();
      });

      todoList.appendChild(li);
    });

    updateTodoProgress();
  }

  /**
   * 새 할 일 추가
   */
  function addTodo() {
    const text = todoInput.value.trim();
    if (!text) return;  // 빈 칸이면 추가하지 않음

    todos.push({ text: text, done: false });
    sortTodos(); // 새로 추가한 항목도 함께 정렬
    saveTodos();
    renderTodos();
    todoInput.value = '';  // 입력창 비우기
  }

  // + 버튼 클릭
  todoAddBtn.addEventListener('click', addTodo);

  // Enter 키 입력
  todoInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') addTodo();
  });

  // [완료 청소] 버튼 클릭 시 완료된 항목들만 배열에서 제외(필터링) 후 화면 갱신
  todoCleanupBtn.addEventListener('click', function () {
    todos = todos.filter(function (todo) {
      return !todo.done;
    });
    saveTodos();
    renderTodos();
  });

  // 최초 로드 시 정렬 수행 후 목록 표시
  sortTodos();
  renderTodos();


  // ─────────────────────────────────────────
  // 6단계: D-Day 계산기 위젯
  // ─────────────────────────────────────────

  /**
   * [D-Day 계산기 위젯]
   * 이벤트 이름과 날짜를 설정하면 오늘 기준으로 며칠 남았는지 계산합니다.
   * 설정값은 Local Storage에 저장됩니다.
   */

  const ddayNumber    = document.getElementById('dday-number');
  const ddayEventName = document.getElementById('dday-event-name');
  const ddayNameInput = document.getElementById('dday-name-input');
  const ddayDateInput = document.getElementById('dday-date-input');
  const ddaySetBtn    = document.getElementById('dday-set-btn');

  /**
   * 오늘과 목표 날짜의 차이(일수)를 계산하여 화면에 표시
   */
  function calcDday(name, dateStr) {
    if (!dateStr) return;

    let target = null;

    // YYYY-MM-DD 또는 YYYY/MM/DD 형식 분석 시도
    const delimiter = dateStr.includes('-') ? '-' : (dateStr.includes('/') ? '/' : null);
    if (delimiter) {
      const parts = dateStr.split(delimiter);
      if (parts.length === 3) {
        const yyyy = parseInt(parts[0], 10);
        const mm   = parseInt(parts[1], 10) - 1; // 자바스크립트는 0월부터 시작하므로 -1
        const dd   = parseInt(parts[2], 10);
        if (!isNaN(yyyy) && !isNaN(mm) && !isNaN(dd)) {
          target = new Date(yyyy, mm, dd);
        }
      }
    }

    // 분석에 실패했다면 브라우저 기본 Date 파서 사용
    if (!target || isNaN(target.getTime())) {
      target = new Date(dateStr);
    }

    // 유효한 날짜가 아니면 복구 불가능하므로 '--'로 표시하고 종료
    if (!target || isNaN(target.getTime())) {
      ddayNumber.textContent = '--';
      return;
    }

    const today  = new Date();

    // 시, 분, 초, 밀리초를 동일하게 0으로 맞춰 날짜 차이만 정확히 계산합니다.
    today.setHours(0, 0, 0, 0);
    target.setHours(0, 0, 0, 0);

    const diff = Math.round((target - today) / (1000 * 60 * 60 * 24));

    ddayEventName.textContent = '📌 ' + name;

    if (diff > 0) {
      ddayNumber.textContent = 'D-' + diff;  // 앞으로 남은 날
    } else if (diff === 0) {
      ddayNumber.textContent = 'D-Day';       // 오늘!
    } else {
      ddayNumber.textContent = 'D+' + Math.abs(diff);  // 지난 날
    }
  }

  // 설정 버튼 클릭
  ddaySetBtn.addEventListener('click', function () {
    const name    = ddayNameInput.value.trim();
    const dateStr = ddayDateInput.value;

    if (!name || !dateStr) {
      alert('이벤트 이름과 날짜를 모두 입력해 주세요.');
      return;
    }

    // Local Storage에 저장
    localStorage.setItem('workspace_dday', JSON.stringify({ name, dateStr }));
    calcDday(name, dateStr);
  });

  // 페이지 로드 시 저장된 D-Day 불러오기
  const savedDday = JSON.parse(localStorage.getItem('workspace_dday') || 'null');
  if (savedDday) {
    // 저장된 데이터가 있으면 불러와서 표시
    ddayNameInput.value = savedDday.name;
    ddayDateInput.value = savedDday.dateStr;
    calcDday(savedDday.name, savedDday.dateStr);
  } else {
    // 저장된 데이터가 없으면 → 오늘 날짜와 '오늘'이라는 이벤트를 기본값으로 계산 및 지정
    const today = new Date();
    const yyyy  = today.getFullYear();
    const mm    = String(today.getMonth() + 1).padStart(2, '0');
    const dd    = String(today.getDate()).padStart(2, '0');
    const defaultDateStr = `${yyyy}-${mm}-${dd}`;

    ddayNameInput.value = '오늘';
    ddayDateInput.value = defaultDateStr;
    calcDday('오늘', defaultDateStr);
  }



  // ─────────────────────────────────────────
  // 7단계: 아침 외국어 학습 위젯 (북마크 대체)
  // ─────────────────────────────────────────

  /**
   * [아침 외국어 학습 위젯]
   * 매일 아침 받아오는 오늘의 영어 및 스페인어 문장을 기록하여 명언 카드 형태로 학습합니다.
   * 모든 데이터는 Local Storage에 영구 보존됩니다.
   */

  const elForeignStudy = document.getElementById('widget-foreign-study');
  const STUDY_STORAGE_KEY = 'workspace_foreign_study_data';

  /**
   * 저장소에서 학습 데이터를 로드하여 화면을 초기화하는 함수
   */
  function initForeignStudy() {
    const savedData = JSON.parse(localStorage.getItem(STUDY_STORAGE_KEY) || 'null');
    
    // 데이터가 있고 두 문장 모두 채워져 있다면 카드 뷰를 렌더링하고,
    // 그렇지 않다면 입력 폼을 렌더링합니다.
    if (savedData && (savedData.english || savedData.spanish)) {
      renderStudyCard(savedData);
    } else {
      renderStudyInputForm();
    }
  }

  /**
   * 입력 폼을 렌더링하는 함수
   */
  function renderStudyInputForm(defaultEnglish = '', defaultSpanish = '') {
    // 만약 이미 저장된 데이터가 있다면 기본값으로 불러옵니다.
    const savedData = JSON.parse(localStorage.getItem(STUDY_STORAGE_KEY) || 'null');
    const englishVal = defaultEnglish || (savedData ? savedData.english : '');
    const spanishVal = defaultSpanish || (savedData ? savedData.spanish : '');

    elForeignStudy.innerHTML = `
      <div class="widget-label">📖 아침 외국어 학습</div>
      <div class="study-form">
        <div class="study-input-group">
          <label class="study-input-label" for="study-en-input">🇬🇧 English</label>
          <input 
            type="text" 
            id="study-en-input" 
            class="study-input" 
            placeholder="Today's English sentence..." 
            value="${englishVal}"
            maxlength="200"
          />
        </div>
        <div class="study-input-group">
          <label class="study-input-label" for="study-es-input">🇪🇸 Español</label>
          <input 
            type="text" 
            id="study-es-input" 
            class="study-input" 
            placeholder="Today's Spanish sentence..." 
            value="${spanishVal}"
            maxlength="200"
          />
        </div>
        <button class="btn-study-start" id="btn-study-start">오늘의 학습 시작 🚀</button>
      </div>
    `;

    // 학습 시작 버튼 이벤트 연결
    document.getElementById('btn-study-start').addEventListener('click', saveStudySentences);
  }

  /**
   * 입력된 문장을 로컬 스토리지에 저장하고 카드 뷰로 전환하는 함수
   */
  function saveStudySentences() {
    const enInput = document.getElementById('study-en-input');
    const esInput = document.getElementById('study-es-input');
    
    const englishText = enInput ? enInput.value.trim() : '';
    const spanishText = esInput ? esInput.value.trim() : '';

    if (!englishText && !spanishText) {
      alert('영어 또는 스페인어 중 최소 하나의 문장은 입력해 주세요.');
      return;
    }

    const studyData = {
      english: englishText,
      spanish: spanishText,
      updatedAt: Date.now()
    };

    // 로컬 스토리지 영구 저장
    localStorage.setItem(STUDY_STORAGE_KEY, JSON.stringify(studyData));

    // 카드 화면으로 즉시 전환
    renderStudyCard(studyData);
  }

  /**
   * 문장이 담긴 아름다운 학습 카드를 렌더링하는 함수
   */
  function renderStudyCard(data) {
    let cardHtml = `
      <div class="widget-label">📖 아침 외국어 학습</div>
      <div class="study-card-view">
        <button class="btn-study-edit" id="btn-study-edit" title="오늘의 문장 수정">✏️</button>
    `;

    // 영어 문장이 있을 때만 렌더링
    if (data.english) {
      cardHtml += `
        <div class="study-sentence-row">
          <span class="study-badge en">🇬🇧 English</span>
          <div class="study-sentence-text">"${data.english}"</div>
        </div>
      `;
    }

    // 스페인어 문장이 있을 때만 렌더링
    if (data.spanish) {
      cardHtml += `
        <div class="study-sentence-row">
          <span class="study-badge es">🇪🇸 Español</span>
          <div class="study-sentence-text">"${data.spanish}"</div>
        </div>
      `;
    }

    cardHtml += `
      </div>
    `;

    elForeignStudy.innerHTML = cardHtml;

    // 연필 수정 버튼 클릭 시 입력 폼으로 복귀 (기존 값 자동 기입)
    document.getElementById('btn-study-edit').addEventListener('click', function () {
      renderStudyInputForm(data.english, data.spanish);
    });
  }

  // 페이지 로드 시 학습 위젯 초기 로딩
  initForeignStudy();


  // ─────────────────────────────────────────
  // 8단계: 미니 계산기 위젯
  // ─────────────────────────────────────────

  /**
   * [미니 계산기 위젯]
   * 숫자와 연산자 버튼을 눌러 계산합니다.
   * C(초기화), +/-(부호변환), %(퍼센트), = (결과) 지원
   */

  const calcDisplay    = document.getElementById('calc-display');
  const calcExpression = document.getElementById('calc-expression');
  const calcPad        = document.querySelector('.calc-pad');

  // 계산기 내부 상태
  let calcCurrent   = '0';     // 현재 화면에 보이는 숫자 문자열
  let calcPrev      = '';      // 이전 숫자
  let calcOperator  = '';      // 선택된 연산자 (+, -, *, /)
  let calcShouldReset = false; // 다음 숫자 입력 시 화면을 초기화할지 여부

  /**
   * 계산기 화면 업데이트
   */
  function calcUpdateDisplay(value) {
    calcDisplay.textContent = value;
  }

  // 계산기 버튼 클릭 이벤트 (이벤트 위임: 패드 전체에 하나만 등록)
  calcPad.addEventListener('click', function (e) {
    const btn    = e.target.closest('.calc-btn');
    if (!btn) return;
    const action = btn.dataset.action;
    const value  = btn.dataset.value;

    if (action === 'number') {
      // 숫자 버튼
      if (calcCurrent === '0' || calcShouldReset) {
        calcCurrent = value;
        calcShouldReset = false;
      } else {
        if (calcCurrent.length >= 12) return;  // 최대 12자리 제한
        calcCurrent += value;
      }
      calcUpdateDisplay(calcCurrent);

    } else if (action === 'dot') {
      // 소수점
      if (calcShouldReset) { calcCurrent = '0'; calcShouldReset = false; }
      if (!calcCurrent.includes('.')) {
        calcCurrent += '.';
        calcUpdateDisplay(calcCurrent);
      }

    } else if (action === 'operator') {
      // 연산자 버튼 (+, -, *, /)
      if (calcOperator && !calcShouldReset) {
        // 이전 연산이 있으면 먼저 계산
        const result = calcCompute(parseFloat(calcPrev), parseFloat(calcCurrent), calcOperator);
        calcCurrent = String(result);
        calcUpdateDisplay(calcCurrent);
      }
      calcPrev     = calcCurrent;
      calcOperator = value;
      calcExpression.textContent = calcCurrent + ' ' + value;
      calcShouldReset = true;

    } else if (action === 'equals') {
      // = 버튼
      if (!calcOperator) return;
      const result = calcCompute(parseFloat(calcPrev), parseFloat(calcCurrent), calcOperator);
      calcExpression.textContent = `${calcPrev} ${calcOperator} ${calcCurrent} =`;
      calcCurrent  = String(result);
      calcOperator = '';
      calcPrev     = '';
      calcShouldReset = true;
      calcUpdateDisplay(calcCurrent);

    } else if (action === 'clear') {
      // C 버튼: 초기화
      calcCurrent   = '0';
      calcPrev      = '';
      calcOperator  = '';
      calcShouldReset = false;
      calcExpression.textContent = '';
      calcUpdateDisplay('0');

    } else if (action === 'sign') {
      // +/- 버튼: 부호 반전
      calcCurrent = String(parseFloat(calcCurrent) * -1);
      calcUpdateDisplay(calcCurrent);

    } else if (action === 'percent') {
      // % 버튼: 100으로 나누기
      calcCurrent = String(parseFloat(calcCurrent) / 100);
      calcUpdateDisplay(calcCurrent);
    }
  });

  /**
   * 두 숫자를 연산자로 계산하는 함수
   */
  function calcCompute(a, b, op) {
    let result;
    if (op === '+') result = a + b;
    else if (op === '-') result = a - b;
    else if (op === '*') result = a * b;
    else if (op === '/') result = b !== 0 ? a / b : 'Error';

    // 부동소수점 오류 방지 (예: 0.1+0.2 = 0.30000000000000004 방지)
    if (typeof result === 'number') {
      result = parseFloat(result.toPrecision(10));
    }
    return result;
  }


  // ─────────────────────────────────────────
  // 9단계: 습관 트래커 위젯
  // ─────────────────────────────────────────

  /**
   * [습관 트래커 위젯]
   * 기본 습관 5개가 제공되며, 클릭하면 완료 처리됩니다.
   * 날짜가 바뀌면(자정) 자동으로 체크가 초기화됩니다.
   * 모든 데이터는 Local Storage에 저장됩니다.
   */

  // 기본 습관 목록 (처음 실행 시 이것으로 시작)
  const DEFAULT_HABITS = [
    // type:'counter' = 방울 카운터형 습관 (count/max 사용)
    { emoji: '💧', name: '물 마시기', type: 'counter', count: 0, max: 8, unit: '잔', theme: 'water', done: false },
    { emoji: '🏃', name: '운동하기', type: 'counter', count: 0, max: 8, unit: '세트', theme: 'exercise', done: false }
  ];

  // 화면 요소
  const habitList         = document.getElementById('habit-list');
  const habitProgressBar  = document.getElementById('habit-progress-bar');
  const habitProgressText = document.getElementById('habit-progress-text');

  /**
   * 오늘 날짜를 "2026-06-25" 형식의 문자열로 반환
   */
  function getTodayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  /**
   * Local Storage에서 습관 데이터를 불러옴.
   * 저장된 날짜가 오늘이 아니면 → 모든 체크를 초기화 (자정 리셋)
   */
  function loadHabits() {
    const savedDate   = localStorage.getItem('workspace_habit_date');
    const savedHabits = JSON.parse(localStorage.getItem('workspace_habits') || 'null');
    const today       = getTodayStr();

    // ★ 구형 데이터 감지: 저장된 개수가 기본(2개)과 다르거나 카운터 타입이 아닌 경우 새 형식으로 자동 교체
    const needsMigration = !savedHabits || savedHabits.length !== DEFAULT_HABITS.length || savedHabits.some(function(h) {
      return (h.name === '물 마시기' || h.name === '운동하기') && h.type !== 'counter';
    });

    if (needsMigration) {
      // 구형 형식이거나 데이터가 없으므로 새 템플릿으로 초기화
      const fresh = JSON.parse(JSON.stringify(DEFAULT_HABITS)); // 깊은 복사
      localStorage.setItem('workspace_habit_date', today);
      localStorage.setItem('workspace_habits', JSON.stringify(fresh));
      return fresh;
    }

    if (savedDate === today) {
      // 오늘 날짜와 같으면 → 저장된 데이터 그대로 사용
      return savedHabits;
    } else {
      // ★ 자정 리셋: done 초기화 + counter 타입은 count도 0으로
      const reset = savedHabits.map(function (h) {
        if (h.type === 'counter') {
          return { emoji: h.emoji, name: h.name, type: 'counter', count: 0, max: h.max, unit: h.unit || '회', theme: h.theme, done: false };
        }
        return { emoji: h.emoji, name: h.name, done: false };
      });
      localStorage.setItem('workspace_habit_date', today);
      localStorage.setItem('workspace_habits', JSON.stringify(reset));
      return reset;
    }
  }

  /**
   * Local Storage에 현재 습관 데이터 저장
   */
  function saveHabits(habits) {
    localStorage.setItem('workspace_habits', JSON.stringify(habits));
    localStorage.setItem('workspace_habit_date', getTodayStr());
  }

  /**
   * 진행 바와 카운트 텍스트 업데이트
   */
  function updateHabitProgress(habits) {
    const total = habits.length;
    const done  = habits.filter(function (h) { return h.done; }).length;
    const pct   = total === 0 ? 0 : Math.round((done / total) * 100);

    // HTML에서 진행바 영역이 제거되었으므로, 요소가 존재할 때만 값을 변경하여 오류를 방지합니다.
    if (habitProgressBar) {
      habitProgressBar.style.width  = pct + '%';
    }
    if (habitProgressText) {
      habitProgressText.textContent = `${done} / ${total}`;
    }
  }

  /**
   * 화면에 습관 목록을 새로 그리기
   */
  function renderHabits(habits) {
    habitList.innerHTML = '';

    // 모든 습관 완료 시 축하 메시지 표시 (목록을 유지하기 위해 return을 제거함)
    const allDone = habits.every(function (h) { return h.done; });
    if (allDone && habits.length > 0) {
      const msg = document.createElement('div');
      msg.className   = 'habit-all-done';
      msg.textContent = '🎉 오늘 모든 습관 완료!';
      habitList.appendChild(msg);
    }

    habits.forEach(function (habit, index) {

      // ─── 카운터 형 습관 (물 마시기, 운동하기 등) ───
      if (habit.type === 'counter') {
        const li = document.createElement('li');
        const themeClass = habit.theme ? 'theme-' + habit.theme : 'theme-water';
        li.className = 'habit-item habit-counter ' + themeClass + (habit.done ? ' done' : '');

        // 상단 행: 이모지 + 이름 + "X / Y" 텍스트
        const topRow = document.createElement('div');
        topRow.className = 'counter-top-row';

        const emojiSpan = document.createElement('span');
        emojiSpan.className = 'habit-emoji';
        emojiSpan.textContent = habit.emoji;

        const nameSpan = document.createElement('span');
        nameSpan.className = 'habit-name';
        nameSpan.textContent = habit.name;

        const countSpan = document.createElement('span');
        countSpan.className = 'counter-count-text';
        countSpan.textContent = habit.count + ' / ' + habit.max + (habit.unit || '회');

        topRow.appendChild(emojiSpan);
        topRow.appendChild(nameSpan);
        topRow.appendChild(countSpan);

        // 카운터 원형 버튼들이 들어가는 행
        const dropsRow = document.createElement('div');
        dropsRow.className = 'counter-drops';

        for (var i = 0; i < habit.max; i++) {
          // 클로저 문제 방지: 즉시실행 함수 사용
          (function(idx) {
            const drop = document.createElement('button');
            drop.type = 'button';
            drop.className = 'habit-drop' + (idx < habit.count ? ' filled' : '');
            drop.setAttribute('aria-label', (idx + 1) + (habit.unit || '회') + '째');
            drop.title = (idx + 1) + (habit.unit || '회') + '째';

            drop.addEventListener('click', function (e) {
              e.stopPropagation();
              if (idx < habits[index].count) {
                // 이미 선택된 인덱스 클릭 -> 선택한 개수만큼 줄임 (0도 가능)
                habits[index].count = idx;
              } else {
                // 비어있는 인덱스 클릭 -> 1개 추가
                habits[index].count = idx + 1;
              }
              // 최대치에 도달하면 완료 처리
              habits[index].done = (habits[index].count >= habits[index].max);

              saveHabits(habits);
              renderHabits(habits);
              updateHabitProgress(habits);
            });

            dropsRow.appendChild(drop);
          })(i);
        }

        li.appendChild(topRow);
        li.appendChild(dropsRow);
        habitList.appendChild(li);
        return;  // forEach의 이번 반복 종료
      }

      // ─── 일반 타입 습관: 체크박스 형 ───
      const li = document.createElement('li');
      li.className = 'habit-item' + (habit.done ? ' done' : '');

      li.innerHTML = `
        <div class="habit-check">${habit.done ? '✓' : ''}</div>
        <span class="habit-emoji">${habit.emoji}</span>
        <span class="habit-name">${habit.name}</span>
      `;

      // 항목 클릭 → 완료 토글
      li.addEventListener('click', function () {
        habits[index].done = !habits[index].done;
        saveHabits(habits);
        renderHabits(habits);
        updateHabitProgress(habits);
      });

      habitList.appendChild(li);
    });

    updateHabitProgress(habits);
  }

  // 페이지 로드 시 습관 데이터 불러와서 표시
  const habits = loadHabits();
  renderHabits(habits);


}); // DOMContentLoaded 끝


