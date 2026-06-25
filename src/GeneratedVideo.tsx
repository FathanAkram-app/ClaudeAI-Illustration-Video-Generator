import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

export const videoConfig = {
  durationInFrames: 1033,
  fps: 30,
  width: 1080,
  height: 1080,
};

const COL = {
  bg0: "#0a0e1a",
  bg1: "#0f1626",
  panel: "#141d31",
  panelEdge: "#22304d",
  blue: "#3b82f6",
  teal: "#2dd4bf",
  orange: "#f59e0b",
  text: "#e8eefc",
  sub: "#8ea3c9",
};

const FONT =
  "'Segoe UI', 'Helvetica Neue', Arial, system-ui, sans-serif";

const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const drift = interpolate(frame, [0, 990], [0, 40], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(1200px 800px at ${30 + drift}% 20%, #16233f 0%, ${COL.bg1} 45%, ${COL.bg0} 100%)`,
      }}
    >
      <svg width="1080" height="1080" style={{ position: "absolute", opacity: 0.06 }}>
        {Array.from({ length: 23 }).map((_, i) => (
          <line key={`v${i}`} x1={i * 48} y1={0} x2={i * 48} y2={1080} stroke="#5b7cc0" strokeWidth={1} />
        ))}
        {Array.from({ length: 23 }).map((_, i) => (
          <line key={`h${i}`} x1={0} y1={i * 48} x2={1080} y2={i * 48} stroke="#5b7cc0" strokeWidth={1} />
        ))}
      </svg>
      <div
        style={{
          position: "absolute",
          width: 420,
          height: 420,
          left: -80,
          bottom: -120,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(45,212,191,0.18), transparent 70%)",
          filter: "blur(20px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 460,
          height: 460,
          right: -120,
          top: -100,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(59,130,246,0.16), transparent 70%)",
          filter: "blur(20px)",
        }}
      />
    </AbsoluteFill>
  );
};

const HeaderBar: React.FC<{ stage: string; appear: number }> = ({ stage, appear }) => {
  return (
    <div
      style={{
        position: "absolute",
        top: 44,
        left: 0,
        width: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        opacity: appear,
      }}
    >
      <div
        style={{
          fontFamily: FONT,
          fontSize: 38,
          fontWeight: 800,
          color: COL.text,
          letterSpacing: 0.5,
        }}
      >
        How <span style={{ color: COL.teal }}>Apache Kafka</span> Works
      </div>
      <div
        style={{
          marginTop: 10,
          fontFamily: FONT,
          fontSize: 18,
          fontWeight: 700,
          letterSpacing: 3,
          color: COL.orange,
          textTransform: "uppercase",
        }}
      >
        {stage}
      </div>
    </div>
  );
};

const TitleCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 200 } });
  const scale = interpolate(s, [0, 1], [0.85, 1]);
  const opacity = interpolate(frame, [0, 15], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const outOpacity = interpolate(frame, [105, 120], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const lineW = interpolate(frame, [20, 55], [0, 360], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        opacity: opacity * outOpacity,
      }}
    >
      <div style={{ transform: `scale(${scale})`, textAlign: "center" }}>
        <svg width="150" height="150" viewBox="0 0 100 100" style={{ marginBottom: 24 }}>
          <circle cx="50" cy="22" r="9" fill={COL.teal} />
          <circle cx="30" cy="55" r="9" fill={COL.blue} />
          <circle cx="70" cy="55" r="9" fill={COL.blue} />
          <circle cx="30" cy="80" r="7" fill={COL.orange} />
          <circle cx="70" cy="80" r="7" fill={COL.orange} />
          <line x1="50" y1="22" x2="32" y2="50" stroke={COL.sub} strokeWidth="3" />
          <line x1="50" y1="22" x2="68" y2="50" stroke={COL.sub} strokeWidth="3" />
          <line x1="30" y1="55" x2="30" y2="74" stroke={COL.sub} strokeWidth="3" />
          <line x1="70" y1="55" x2="70" y2="74" stroke={COL.sub} strokeWidth="3" />
        </svg>
        <div
          style={{
            fontFamily: FONT,
            fontSize: 72,
            fontWeight: 900,
            color: COL.text,
            letterSpacing: 1,
          }}
        >
          How <span style={{ color: COL.teal }}>Apache Kafka</span>
        </div>
        <div
          style={{
            fontFamily: FONT,
            fontSize: 72,
            fontWeight: 900,
            color: COL.text,
          }}
        >
          Works
        </div>
        <div
          style={{
            height: 5,
            width: lineW,
            margin: "28px auto 0",
            borderRadius: 4,
            background: `linear-gradient(90deg, ${COL.blue}, ${COL.teal}, ${COL.orange})`,
          }}
        />
        <div
          style={{
            marginTop: 24,
            fontFamily: FONT,
            fontSize: 24,
            color: COL.sub,
            letterSpacing: 4,
            textTransform: "uppercase",
          }}
        >
          The Distributed Event Streaming Platform
        </div>
      </div>
    </AbsoluteFill>
  );
};

const AppIcon: React.FC<{ color: string; label: string }> = ({ color, label }) => {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div
        style={{
          width: 78,
          height: 78,
          borderRadius: 18,
          background: `linear-gradient(145deg, ${color}, ${COL.panel})`,
          border: `2px solid ${color}`,
          boxShadow: `0 0 22px ${color}66`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <rect x="3" y="4" width="18" height="13" rx="2" stroke={COL.text} strokeWidth="1.8" />
          <line x1="3" y1="8" x2="21" y2="8" stroke={COL.text} strokeWidth="1.8" />
          <circle cx="5.5" cy="6" r="0.9" fill={COL.text} />
          <circle cx="8" cy="6" r="0.9" fill={COL.text} />
        </svg>
      </div>
      <div
        style={{
          marginTop: 8,
          fontFamily: FONT,
          fontSize: 14,
          color: COL.sub,
          fontWeight: 600,
        }}
      >
        {label}
      </div>
    </div>
  );
};

const Producers: React.FC<{ local: number }> = ({ local }) => {
  const { fps } = useVideoConfig();
  const labels = ["Web App", "Mobile", "Service"];
  const colors = [COL.blue, COL.teal, COL.orange];
  return (
    <div
      style={{
        position: "absolute",
        left: 70,
        top: 360,
        display: "flex",
        flexDirection: "column",
        gap: 56,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: -54,
          left: -6,
          fontFamily: FONT,
          fontSize: 22,
          fontWeight: 800,
          color: COL.blue,
          letterSpacing: 2,
        }}
      >
        PRODUCERS
      </div>
      {labels.map((l, i) => {
        const s = spring({
          frame: local - i * 8,
          fps,
          config: { damping: 14, stiffness: 120 },
        });
        return (
          <div
            key={l}
            style={{
              opacity: interpolate(s, [0, 1], [0, 1]),
              transform: `translateX(${interpolate(s, [0, 1], [-40, 0])}px)`,
            }}
          >
            <AppIcon color={colors[i]} label={l} />
          </div>
        );
      })}
    </div>
  );
};

const Packet: React.FC<{
  x: number;
  y: number;
  color: string;
}> = ({ x, y, color }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: 26,
      height: 18,
      borderRadius: 5,
      background: color,
      boxShadow: `0 0 14px ${color}, 0 0 4px ${color}`,
      border: "1px solid rgba(255,255,255,0.5)",
    }}
  />
);

const FlowPackets: React.FC<{ local: number }> = ({ local }) => {
  const colors = [COL.blue, COL.teal, COL.orange];
  const startYs = [388, 528, 668];
  const startX = 170;
  const endX = 470;
  const endY = 528;
  const packets: React.ReactNode[] = [];
  for (let lane = 0; lane < 3; lane++) {
    for (let k = 0; k < 4; k++) {
      const t0 = lane * 6 + k * 22;
      const p = interpolate(local, [t0, t0 + 40], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.inOut(Easing.quad),
      });
      if (p <= 0 || p >= 1) continue;
      const x = interpolate(p, [0, 1], [startX, endX]);
      const y = interpolate(p, [0, 1], [startYs[lane], endY]);
      const op = interpolate(p, [0, 0.1, 0.85, 1], [0, 1, 1, 0]);
      packets.push(
        <div key={`${lane}-${k}`} style={{ opacity: op }}>
          <Packet x={x} y={y} color={colors[lane]} />
        </div>
      );
    }
  }
  return (
    <>
      <svg width="1080" height="1080" style={{ position: "absolute", left: 0, top: 0 }}>
        {startYs.map((sy, i) => (
          <line
            key={i}
            x1={startX}
            y1={sy + 9}
            x2={endX + 13}
            y2={endY + 9}
            stroke={colors[i]}
            strokeWidth={2}
            strokeDasharray="5 7"
            opacity={0.35}
          />
        ))}
      </svg>
      {packets}
    </>
  );
};

const Cluster: React.FC<{ local: number }> = ({ local }) => {
  const { fps } = useVideoConfig();
  const s = spring({ frame: local, fps, config: { damping: 16, stiffness: 90 } });
  const op = interpolate(s, [0, 1], [0, 1]);
  const scale = interpolate(s, [0, 1], [0.7, 1]);
  return (
    <div
      style={{
        position: "absolute",
        left: 480,
        top: 380,
        opacity: op,
        transform: `scale(${scale})`,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: -50,
          left: 0,
          width: 300,
          textAlign: "center",
          fontFamily: FONT,
          fontSize: 22,
          fontWeight: 800,
          color: COL.teal,
          letterSpacing: 2,
        }}
      >
        KAFKA CLUSTER
      </div>
      <div
        style={{
          width: 300,
          padding: "20px 0",
          borderRadius: 22,
          background: "rgba(20,29,49,0.85)",
          border: `2px solid ${COL.panelEdge}`,
          boxShadow: "0 18px 50px rgba(0,0,0,0.5), inset 0 0 30px rgba(45,212,191,0.06)",
          display: "flex",
          flexDirection: "column",
          gap: 16,
          alignItems: "center",
        }}
      >
        {[0, 1, 2].map((i) => {
          const bs = spring({ frame: local - 10 - i * 6, fps, config: { damping: 14 } });
          const pulse = 0.5 + 0.5 * Math.sin((local + i * 20) / 9);
          return (
            <div
              key={i}
              style={{
                opacity: interpolate(bs, [0, 1], [0, 1]),
                width: 250,
                height: 58,
                borderRadius: 12,
                background: `linear-gradient(145deg, #1b2944, ${COL.panel})`,
                border: `1.5px solid ${COL.blue}`,
                boxShadow: `0 0 ${10 + pulse * 12}px rgba(59,130,246,0.4)`,
                display: "flex",
                alignItems: "center",
                paddingLeft: 18,
                gap: 14,
              }}
            >
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 8,
                  background: COL.blue,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: FONT,
                  fontWeight: 800,
                  color: "#fff",
                  fontSize: 16,
                }}
              >
                {i + 1}
              </div>
              <div style={{ fontFamily: FONT, color: COL.text, fontWeight: 700, fontSize: 18 }}>
                Broker {i + 1}
              </div>
              <div
                style={{
                  marginLeft: "auto",
                  marginRight: 16,
                  fontFamily: FONT,
                  fontSize: 12,
                  color: COL.teal,
                  opacity: 0.7 + pulse * 0.3,
                }}
              >
                ● live
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const Partitions: React.FC<{ local: number }> = ({ local }) => {
  const { fps } = useVideoConfig();
  const s = spring({ frame: local, fps, config: { damping: 18, stiffness: 90 } });
  const op = interpolate(s, [0, 1], [0, 1]);
  const laneColors = [COL.blue, COL.teal, COL.orange];
  const cellW = 56;
  const cellH = 46;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, opacity: op }}>
      <div
        style={{
          position: "absolute",
          top: 360,
          left: 70,
          fontFamily: FONT,
          fontSize: 26,
          fontWeight: 800,
          color: COL.text,
        }}
      >
        TOPIC: <span style={{ color: COL.teal }}>user-events</span>
      </div>
      {[0, 1, 2].map((lane) => {
        const y = 430 + lane * 130;
        const appendStart = 14 + lane * 8;
        const visible = Math.max(
          0,
          Math.min(8, Math.floor((local - appendStart) / 9))
        );
        return (
          <div key={lane} style={{ position: "absolute", top: y, left: 70 }}>
            <div
              style={{
                fontFamily: FONT,
                fontSize: 16,
                fontWeight: 700,
                color: laneColors[lane],
                marginBottom: 8,
                letterSpacing: 1,
              }}
            >
              PARTITION {lane}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              {Array.from({ length: 8 }).map((_, c) => {
                const filled = c < visible;
                const justAppeared = c === visible - 1;
                const pop = justAppeared
                  ? spring({
                      frame: local - (appendStart + c * 9),
                      fps,
                      config: { damping: 12, stiffness: 200 },
                    })
                  : 1;
                return (
                  <div
                    key={c}
                    style={{
                      width: cellW,
                      height: cellH,
                      borderRadius: 8,
                      border: `1.5px solid ${filled ? laneColors[lane] : COL.panelEdge}`,
                      background: filled
                        ? `linear-gradient(145deg, ${laneColors[lane]}cc, ${laneColors[lane]}55)`
                        : "rgba(255,255,255,0.02)",
                      boxShadow: filled ? `0 0 12px ${laneColors[lane]}55` : "none",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: FONT,
                      fontWeight: 800,
                      fontSize: 18,
                      color: filled ? "#fff" : COL.sub,
                      transform: filled ? `scale(${interpolate(pop, [0, 1], [0.4, 1])})` : "scale(1)",
                      opacity: filled ? interpolate(pop, [0, 1], [0, 1]) : 0.5,
                    }}
                  >
                    {c}
                  </div>
                );
              })}
              <div
                style={{
                  marginLeft: 8,
                  fontFamily: FONT,
                  fontSize: 13,
                  color: COL.sub,
                  fontWeight: 600,
                }}
              >
                ↑ append
              </div>
            </div>
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          top: 880,
          left: 70,
          fontFamily: FONT,
          fontSize: 17,
          color: COL.sub,
        }}
      >
        Each partition is an <span style={{ color: COL.teal }}>ordered</span>, append-only log.
      </div>
    </div>
  );
};

const Consumers: React.FC<{ local: number }> = ({ local }) => {
  const { fps } = useVideoConfig();
  const laneColors = [COL.blue, COL.teal, COL.orange];
  const op = interpolate(local, [0, 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, opacity: op }}>
      <div
        style={{
          position: "absolute",
          top: 360,
          left: 70,
          fontFamily: FONT,
          fontSize: 24,
          fontWeight: 800,
          color: COL.orange,
          letterSpacing: 1,
        }}
      >
        CONSUMER GROUP: <span style={{ color: COL.text }}>analytics</span>
      </div>
      {[0, 1, 2].map((lane) => {
        const y = 430 + lane * 130;
        const reading = interpolate(
          ((local - lane * 7 + 300) % 50) / 50,
          [0, 1],
          [0, 1]
        );
        const px = interpolate(reading, [0, 1], [150, 700]);
        const offset = Math.min(99, Math.floor((local - lane * 5) / 6) + lane * 11);
        const cs = spring({ frame: local - lane * 6, fps, config: { damping: 14 } });
        return (
          <div key={lane}>
            <div
              style={{
                position: "absolute",
                top: y,
                left: 70,
                width: 70,
                height: 50,
                borderRadius: 8,
                border: `1.5px solid ${laneColors[lane]}`,
                background: `${laneColors[lane]}33`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: FONT,
                fontSize: 13,
                fontWeight: 700,
                color: COL.text,
              }}
            >
              P{lane}
            </div>
            <svg width="1080" height="80" style={{ position: "absolute", top: y, left: 0 }}>
              <line
                x1={150}
                y1={25}
                x2={700}
                y2={25}
                stroke={laneColors[lane]}
                strokeWidth={2}
                strokeDasharray="5 7"
                opacity={0.4}
              />
            </svg>
            <div
              style={{
                position: "absolute",
                top: y + 16,
                left: px,
                width: 26,
                height: 18,
                borderRadius: 5,
                background: laneColors[lane],
                boxShadow: `0 0 14px ${laneColors[lane]}`,
                border: "1px solid rgba(255,255,255,0.5)",
              }}
            />
            <div
              style={{
                position: "absolute",
                top: y - 6,
                left: 720,
                width: 250,
                height: 62,
                borderRadius: 12,
                background: `linear-gradient(145deg, #1b2944, ${COL.panel})`,
                border: `1.5px solid ${laneColors[lane]}`,
                boxShadow: `0 0 16px ${laneColors[lane]}40`,
                display: "flex",
                alignItems: "center",
                paddingLeft: 16,
                gap: 12,
                opacity: interpolate(cs, [0, 1], [0, 1]),
                transform: `translateX(${interpolate(cs, [0, 1], [30, 0])}px)`,
              }}
            >
              <svg width="28" height="28" viewBox="0 0 24 24">
                <circle cx="12" cy="8" r="4" fill={laneColors[lane]} />
                <path d="M4 20 Q12 13 20 20" fill={laneColors[lane]} />
              </svg>
              <div>
                <div style={{ fontFamily: FONT, fontSize: 16, fontWeight: 700, color: COL.text }}>
                  Consumer {lane + 1}
                </div>
                <div style={{ fontFamily: FONT, fontSize: 13, color: COL.sub }}>
                  offset: <span style={{ color: laneColors[lane], fontWeight: 700 }}>{offset}</span>
                </div>
              </div>
            </div>
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          top: 880,
          left: 70,
          fontFamily: FONT,
          fontSize: 17,
          color: COL.sub,
        }}
      >
        Consumers read in <span style={{ color: COL.orange }}>parallel</span> — one per partition.
      </div>
    </div>
  );
};

const Closing: React.FC<{ local: number }> = ({ local }) => {
  const { fps } = useVideoConfig();
  const op = interpolate(local, [0, 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const words = ["Distributed.", "Ordered.", "Replayable."];
  const wordColors = [COL.blue, COL.teal, COL.orange];
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: op }}>
      <div
        style={{
          fontFamily: FONT,
          fontSize: 30,
          color: COL.sub,
          letterSpacing: 4,
          textTransform: "uppercase",
          marginBottom: 30,
        }}
      >
        Apache Kafka
      </div>
      <div style={{ display: "flex", gap: 26 }}>
        {words.map((w, i) => {
          const ws = spring({ frame: local - 10 - i * 12, fps, config: { damping: 14, stiffness: 120 } });
          return (
            <div
              key={w}
              style={{
                fontFamily: FONT,
                fontSize: 58,
                fontWeight: 900,
                color: wordColors[i],
                opacity: interpolate(ws, [0, 1], [0, 1]),
                transform: `translateY(${interpolate(ws, [0, 1], [30, 0])}px)`,
                textShadow: `0 0 24px ${wordColors[i]}66`,
              }}
            >
              {w}
            </div>
          );
        })}
      </div>
      <div
        style={{
          height: 5,
          width: interpolate(local, [30, 60], [0, 520], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          marginTop: 40,
          borderRadius: 4,
          background: `linear-gradient(90deg, ${COL.blue}, ${COL.teal}, ${COL.orange})`,
        }}
      />
      <div
        style={{
          marginTop: 30,
          fontFamily: FONT,
          fontSize: 22,
          color: COL.sub,
        }}
      >
        The backbone of real-time data.
      </div>
    </AbsoluteFill>
  );
};

export const GeneratedVideo: React.FC = () => {
  const frame = useCurrentFrame();

  const headerOpacity = interpolate(frame, [120, 140], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const headerOut = interpolate(frame, [855, 870], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  let stage = "";
  if (frame >= 120 && frame < 270) stage = "Stage 1 — Producers";
  else if (frame >= 270 && frame < 450) stage = "Stage 2 — Brokers";
  else if (frame >= 450 && frame < 660) stage = "Stage 3 — Partitions";
  else if (frame >= 660 && frame < 870) stage = "Stage 4 — Consumers";

  return (
    <AbsoluteFill style={{ background: COL.bg0 }}>
      <Audio src={staticFile("voiceover.wav")} />
      <Background />

      {frame < 120 && <TitleCard />}

      {frame >= 120 && frame < 870 && (
        <HeaderBar stage={stage} appear={headerOpacity * headerOut} />
      )}

      <Sequence from={120} durationInFrames={150}>
        <Producers local={frame - 120} />
        <FlowPackets local={frame - 120} />
      </Sequence>

      <Sequence from={270} durationInFrames={180}>
        <Cluster local={frame - 270} />
      </Sequence>

      <Sequence from={450} durationInFrames={210}>
        <Partitions local={frame - 450} />
      </Sequence>

      <Sequence from={660} durationInFrames={210}>
        <Consumers local={frame - 660} />
      </Sequence>

      <Sequence from={870} durationInFrames={120}>
        <Closing local={frame - 870} />
      </Sequence>
    </AbsoluteFill>
  );
};
