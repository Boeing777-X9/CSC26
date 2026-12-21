"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download, Loader2, MapPin, QrCode, Wallet } from "lucide-react";

export interface EventPassCardProps
{
  registrationId: string;
  profileToken?: string | null;
  checkinCode: string;
  cyberspaceId?: string | null;
  participantName: string;
  registrationNo: string;
  course: string;
  yearLabel: string;
  eventTitle: string;
  eventDate: string;
  eventTime?: string | null;
  eventVenue?: string | null;
  isPaid: boolean;
  teamName?: string | null;
  inviteCode?: string | null;
  isTeamLeader?: boolean;
  checkedIn?: boolean;
  allottedRoom?: string | null;
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  startY: number,
  maxWidth: number,
  lineHeight: number
): number
{
  const words = text.split(/\s+/);
  let line = "";
  let y = startY;

  for (const word of words)
  {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && line)
    {
      ctx.fillText(line, x, y);
      line = word;
      y += lineHeight;
    }
    else
    {
      line = candidate;
    }
  }

  if (line)
  {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }

  return y;
}

export default function EventPassCard({
  registrationId,
  profileToken,
  checkinCode,
  cyberspaceId,
  participantName,
  registrationNo,
  course,
  yearLabel,
  eventTitle,
  eventDate,
  eventTime,
  eventVenue,
  isPaid,
  teamName,
  inviteCode,
  isTeamLeader,
  checkedIn = false,
  allottedRoom
}: EventPassCardProps)
{
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [downloadingPng, setDownloadingPng] = useState(false);
  const [loadingWallet, setLoadingWallet] = useState(false);
  const [walletStatus, setWalletStatus] = useState<string | null>(null);

  useEffect(() =>
  {
    let active = true;
    QRCode.toDataURL(checkinCode,
    {
      width: 360,
      margin: 2,
      errorCorrectionLevel: "M",
      color:
      {
        dark: "#090a0f",
        light: "#ffffff"
      }
    })
      .then((url) =>
      {
        if (active)
        {
          setQrDataUrl(url);
        }
      })
      .catch(() =>
      {
      });

    return () =>
    {
      active = false;
    };
  }, [checkinCode]);

  const handleSavePng = async () =>
  {
    if (downloadingPng)
    {
      return;
    }
    setDownloadingPng(true);

    try
    {
      const width = 900;
      const height = 1320;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");

      if (!ctx)
      {
        return;
      }

      ctx.fillStyle = "#090a0f";
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = "#ff7900";
      ctx.fillRect(0, 0, width, 14);

      ctx.strokeStyle = "#232736";
      ctx.lineWidth = 2;
      ctx.strokeRect(28, 36, width - 56, height - 72);

      const leftX = 72;
      const contentWidth = width - 144;

      ctx.fillStyle = "#ff7900";
      ctx.font = "bold 24px monospace";
      ctx.fillText("CYBER SPACE CLUB  ·  MUJ", leftX, 102);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "20px monospace";
      ctx.fillText(isPaid ? "PAID ENTRY PASS" : "EVENT ENTRY PASS", leftX, 136);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 44px sans-serif";
      let cursorY = drawWrappedText(ctx, eventTitle, leftX, 206, contentWidth, 54);

      ctx.fillStyle = "#cbd5e1";
      ctx.font = "24px monospace";
      const metaLine = [eventDate, eventTime, eventVenue].filter(Boolean).join("  |  ");
      cursorY = drawWrappedText(ctx, metaLine, leftX, cursorY + 12, contentWidth, 34);

      ctx.strokeStyle = "#27272a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(leftX, cursorY + 16);
      ctx.lineTo(width - leftX, cursorY + 16);
      ctx.stroke();

      let infoY = cursorY + 64;

      const drawField = (label: string, value: string, x: number, y: number, highlight = false) =>
      {
        ctx.fillStyle = "#71717a";
        ctx.font = "bold 18px monospace";
        ctx.fillText(label, x, y);
        ctx.fillStyle = highlight ? "#ff7900" : "#ffffff";
        ctx.font = "bold 28px sans-serif";
        ctx.fillText(value, x, y + 36);
      };

      drawField("PARTICIPANT", participantName, leftX, infoY);
      drawField("CYBERSPACE ID", cyberspaceId || registrationNo, leftX + 430, infoY, true);

      infoY += 96;
      drawField("MUJ REG NO.", registrationNo, leftX, infoY);
      drawField("YEAR", yearLabel, leftX + 430, infoY);

      infoY += 96;
      ctx.fillStyle = "#71717a";
      ctx.font = "bold 18px monospace";
      ctx.fillText("COURSE", leftX, infoY);
      ctx.fillStyle = "#e4e4e7";
      ctx.font = "24px sans-serif";
      infoY = drawWrappedText(ctx, course, leftX, infoY + 34, contentWidth, 32);

      if (teamName)
      {
        infoY += 26;
        drawField(
          isTeamLeader ? "TEAM (LEADER)" : "TEAM (MEMBER)",
          inviteCode ? `${teamName} (${inviteCode})` : teamName,
          leftX,
          infoY
        );
        infoY += 68;
      }

      infoY += 24;
      drawField(
        "ALLOTTED ROOM",
        allottedRoom ? allottedRoom : "Allotted at check-in",
        leftX,
        infoY,
        Boolean(allottedRoom)
      );

      const qrUrl = await QRCode.toDataURL(checkinCode,
      {
        width: 400,
        margin: 2,
        errorCorrectionLevel: "M",
        color:
        {
          dark: "#000000",
          light: "#ffffff"
        }
      });

      const qrImage = new Image();
      await new Promise<void>((resolve, reject) =>
      {
        qrImage.onload = () => resolve();
        qrImage.onerror = () => reject(new Error("QR render error"));
        qrImage.src = qrUrl;
      });

      const qrBoxSize = 360;
      const qrBoxX = Math.round((width - qrBoxSize) / 2);
      const qrBoxY = Math.max(infoY + 76, 820);

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(qrBoxX - 18, qrBoxY - 18, qrBoxSize + 36, qrBoxSize + 36);
      ctx.drawImage(qrImage, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);

      ctx.fillStyle = "#e4e4e7";
      ctx.font = "bold 24px monospace";
      ctx.textAlign = "center";
      ctx.fillText(checkinCode, width / 2, qrBoxY + qrBoxSize + 60);
      ctx.textAlign = "left";

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob)
      {
        return;
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `CSC-Pass-${cyberspaceId || registrationNo}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    }
    finally
    {
      setDownloadingPng(false);
    }
  };

  const handleGoogleWallet = async () =>
  {
    if (loadingWallet)
    {
      return;
    }
    setLoadingWallet(true);
    setWalletStatus(null);

    try
    {
      const response = await fetch("/api/wallet/google",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
        {
          registrationId,
          profileToken: profileToken ?? null
        })
      });

      const json = await response.json();
      if (!response.ok)
      {
        setWalletStatus(json.error || "Google Wallet is currently under implementation. Please use Save Pass (PNG).");
        return;
      }

      if (!json.configured || !json.saveUrl)
      {
        setWalletStatus("Google Wallet is under implementation right now. Use Save Pass (PNG) for event entry.");
        return;
      }

      window.open(json.saveUrl, "_blank", "noopener,noreferrer");
    }
    catch
    {
      setWalletStatus("Google Wallet is under implementation right now. Use Save Pass (PNG) for event entry.");
    }
    finally
    {
      setLoadingWallet(false);
    }
  };

  return (
    <div className="pt-4 border-t border-white/10 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-zinc-400">
            <QrCode className="w-3.5 h-3.5 text-[#ff7900]" />
            <span>Pass Code</span>
            {checkedIn && (
              <span className="text-emerald-400">/ Checked In</span>
            )}
          </div>

          <div className="text-sm font-mono font-bold text-white tracking-wider">
            {checkinCode}
          </div>

          <div className="flex items-center gap-1.5 text-xs font-mono text-zinc-400">
            <MapPin className="w-3.5 h-3.5 text-[#ff7900] shrink-0" />
            <span>{allottedRoom ? `Room ${allottedRoom}` : "Room allotted at check-in"}</span>
          </div>
        </div>

        <div className="self-start sm:self-auto rounded-lg bg-white p-2 shrink-0">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`QR Pass ${checkinCode}`}
              className="h-28 w-28 block"
            />
          ) : (
            <div className="h-28 w-28 flex items-center justify-center text-xs font-mono text-zinc-500">
              QR
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5">
        <button
          type="button"
          onClick={handleSavePng}
          disabled={downloadingPng}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#ff7900] px-4 py-2 text-xs font-bold text-black hover:bg-[#ff8f2b] transition-colors cursor-pointer disabled:opacity-50"
        >
          {downloadingPng ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          <span>{downloadingPng ? "Preparing PNG..." : "Save Pass (PNG)"}</span>
        </button>

        <button
          type="button"
          onClick={handleGoogleWallet}
          disabled={loadingWallet}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-xs font-mono text-zinc-200 hover:border-white/30 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
        >
          {loadingWallet ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wallet className="w-4 h-4 text-[#ff7900]" />}
          <span>{loadingWallet ? "Loading..." : "Add to Google Wallet"}</span>
        </button>
      </div>

      {walletStatus && (
        <p className="text-xs text-zinc-400">{walletStatus}</p>
      )}
    </div>
  );
}
