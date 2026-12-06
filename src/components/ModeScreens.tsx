import React, { useState } from 'react';
import { Swords, Bot, Users, ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { GameScreen } from '../engine/xiangqiTypes';
import { FallingBambooLeaves } from './FallingBambooLeaves';
import { soundEngine } from '../audio/soundEngine';
import wuxiaTitleBanner from '../assets/images/wuxia_title_banner_1796533435281.jpg';

interface ModeScreensProps {
  screen: Exclude<GameScreen, 'playing'>;
  muted: boolean;
  onToggleMute: () => void;
  onStartBot: () => void;
  onGoPvpSetup: () => void;
  onStartPvp: (redName: string, blackName: string) => void;
  onBackToMenu: () => void;
}

export const ModeScreens: React.FC<ModeScreensProps> = ({
  screen,
  muted,
  onToggleMute,
  onStartBot,
  onGoPvpSetup,
  onStartPvp,
  onBackToMenu,
}) => {
  const [redName, setRedName] = useState('Hồng Quân Kỳ Thủ');
  const [blackName, setBlackName] = useState('Hắc Ảnh Kỳ Thủ');

  const handlePvpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.unlock();
    onStartPvp(redName.trim() || 'Cờ Đỏ', blackName.trim() || 'Cờ Đen');
  };

  return (
    <div
      onClick={() => soundEngine.unlock()}
      className="relative h-dvh w-screen overflow-hidden flex items-center justify-center bg-[#efe6d5] dark:bg-[#090a0d] transition-colors duration-200"
    >
      {/* Cinematic Wuxia Battlefield Backdrop */}
      <img
        src={wuxiaTitleBanner}
        alt="Chiến trường cờ tướng cổ trang"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-25 dark:opacity-55"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-amber-50/65 via-[#f5ecdc]/75 to-[#e8dcc6]/90 dark:from-[#08090c]/55 dark:via-[#08090c]/75 dark:to-[#060709]/95" />

      {/* Gentle Diagonal Falling Bamboo Leaves (Lá trúc & Lá tre) */}
      <FallingBambooLeaves />

      {screen === 'menu' && (
        <div className="relative z-10 max-w-xl w-[92%] px-6 py-8 sm:px-10 sm:py-10 rounded-xl border border-amber-700/40 dark:border-amber-700/60 bg-[#fcf8f0]/92 dark:bg-[#101116]/88 backdrop-blur-md shadow-[0_24px_80px_rgba(0,0,0,0.35)] dark:shadow-[0_24px_80px_rgba(0,0,0,0.9)] text-center">
          {/* Icon 2 cây kiếm + nút bật/tắt âm thanh ngay bên cạnh */}
          <div className="inline-flex items-center justify-center gap-3 mb-4">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full border border-amber-600/50 bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300">
              <Swords className="w-6 h-6" />
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleMute();
              }}
              aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              className="inline-flex items-center justify-center w-12 h-12 rounded-full border border-amber-600/50 bg-white/90 dark:bg-zinc-900/90 hover:bg-amber-100 dark:hover:bg-zinc-800 text-amber-800 dark:text-amber-300 transition-colors shadow-sm cursor-pointer"
            >
              {muted ? (
                <VolumeX className="w-5 h-5 text-rose-600 dark:text-rose-400" />
              ) : (
                <Volume2 className="w-5 h-5 text-amber-700 dark:text-amber-300" />
              )}
            </button>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-stone-900 dark:text-amber-100 text-balance">
            Trò Chơi Cờ Tướng
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-stone-700 dark:text-stone-300 max-w-md mx-auto">
            Bàn cờ gỗ nổi 3D cổ trang · Chuẩn luật thi đấu Việt Nam &amp; Quốc Tế
          </p>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                onStartBot();
              }}
              className="group flex flex-col items-center justify-center gap-2.5 px-6 py-5 rounded-lg border border-amber-700/70 bg-gradient-to-b from-amber-600 to-amber-800 hover:from-amber-500 hover:to-amber-700 text-amber-50 shadow-lg transition-all active:scale-[0.98] cursor-pointer"
            >
              <Bot className="w-7 h-7 text-amber-100 group-hover:scale-110 transition-transform" />
              <span className="text-base font-semibold whitespace-nowrap">Đấu Với BOT AI</span>
              <span className="text-xs text-amber-100/90">
                Đấu trí cùng cao thủ cổ trang
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                onGoPvpSetup();
              }}
              className="group flex flex-col items-center justify-center gap-2.5 px-6 py-5 rounded-lg border border-stone-400 dark:border-stone-600 bg-white dark:bg-zinc-900 hover:bg-stone-100 dark:hover:bg-zinc-800 text-stone-900 dark:text-stone-100 shadow-lg transition-all active:scale-[0.98] cursor-pointer"
            >
              <Users className="w-7 h-7 text-stone-700 dark:text-stone-300 group-hover:scale-110 transition-transform" />
              <span className="text-base font-semibold whitespace-nowrap">Đấu Với Nhau</span>
              <span className="text-xs text-stone-600 dark:text-stone-400">
                Hai người đối kháng trực tiếp
              </span>
            </button>
          </div>
        </div>
      )}

      {screen === 'pvp-setup' && (
        <form
          onSubmit={handlePvpSubmit}
          className="relative z-10 max-w-md w-[92%] px-6 py-7 sm:px-8 sm:py-8 rounded-xl border border-amber-700/40 dark:border-amber-700/60 bg-[#fcf8f0]/94 dark:bg-[#101116]/92 backdrop-blur-md shadow-[0_24px_80px_rgba(0,0,0,0.35)] dark:shadow-[0_24px_80px_rgba(0,0,0,0.92)]"
        >
          <button
            type="button"
            onClick={onBackToMenu}
            className="inline-flex items-center gap-1.5 text-xs text-stone-600 dark:text-stone-400 hover:text-amber-700 dark:hover:text-amber-200 transition-colors mb-4 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại</span>
          </button>

          <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 dark:text-amber-100">
            Ghi Danh Kỳ Thủ
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-stone-600 dark:text-stone-400">
            Mặc định bên Cờ Đỏ ưu tiên khai cuộc trước.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="red-player-name"
                className="block text-xs font-semibold text-rose-700 dark:text-rose-400 mb-1.5"
              >
                Tên Kỳ Thủ — Cờ Đỏ (Đi trước)
              </label>
              <input
                id="red-player-name"
                type="text"
                maxLength={28}
                value={redName}
                onChange={(e) => setRedName(e.target.value)}
                placeholder="Nhập tên người chơi Cờ Đỏ..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-zinc-900/90 border border-rose-300 dark:border-rose-800/70 focus:border-rose-500 focus:outline-none text-sm text-stone-900 dark:text-stone-100"
              />
            </div>

            <div>
              <label
                htmlFor="black-player-name"
                className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1.5"
              >
                Tên Kỳ Thủ — Cờ Đen
              </label>
              <input
                id="black-player-name"
                type="text"
                maxLength={28}
                value={blackName}
                onChange={(e) => setBlackName(e.target.value)}
                placeholder="Nhập tên người chơi Cờ Đen..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-zinc-900/90 border border-stone-300 dark:border-zinc-600/70 focus:border-amber-500 focus:outline-none text-sm text-stone-900 dark:text-stone-100"
              />
            </div>
          </div>

          <button
            type="submit"
            className="mt-6 w-full py-3 rounded-lg bg-gradient-to-b from-amber-600 to-amber-800 hover:from-amber-500 hover:to-amber-700 text-amber-50 font-semibold text-sm shadow-lg transition-transform active:scale-[0.99] cursor-pointer"
          >
            Khai Cuộc Trận Chiến
          </button>
        </form>
      )}
    </div>
  );
};
