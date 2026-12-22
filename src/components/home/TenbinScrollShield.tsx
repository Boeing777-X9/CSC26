"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

interface TargetState {
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  scale: number;
  opacity: number;
}

// Harmonious, pace-calibrated bezier interpolation for Tenbin scroll choreography
function getTargetState(p: number, isDesktop: boolean): TargetState {
  const sideX = isDesktop ? 1.85 : 0.85;
  // Positioned comfortably above the club text and well below the navbar to avoid clipping
  const initialY = isDesktop ? 0.84 : 0.7;
  const initialScale = isDesktop ? 0.68 : 0.52;
  const activeScale = isDesktop ? 0.92 : 0.75;

  if (p <= 0.16) {
    // Stage 0: Hero above text -> Graceful settle into central focus
    const t = Math.max(0, Math.min(1, p / 0.16));
    const ease = t * t * (3 - 2 * t);
    return {
      x: 0,
      y: initialY + (0.12 - initialY) * ease,
      z: 0.0 + 0.3 * ease,
      rotX: 0.0 + 0.05 * ease,
      rotY: 0.0 + 0.18 * ease,
      rotZ: 0.0 - 0.02 * ease,
      scale: initialScale + (activeScale - initialScale) * ease,
      opacity: 1,
    };
  } else if (p <= 0.44) {
    // Stage 1: Smooth drift to LEFT side alongside What We Offer, elegant 3D banking
    const t = Math.max(0, Math.min(1, (p - 0.16) / (0.44 - 0.16)));
    const ease = t * t * (3 - 2 * t);
    return {
      x: 0.0 + (-sideX - 0.0) * ease,
      y: 0.12 + (-0.02 - 0.12) * ease,
      z: 0.3 + (0.15 - 0.3) * ease,
      rotX: 0.05 + (-0.04 - 0.05) * ease,
      rotY: 0.18 + (0.42 - 0.18) * ease,
      rotZ: -0.02 + (-0.01 - -0.02) * ease,
      scale: activeScale + (activeScale * 0.92 - activeScale) * ease,
      opacity: 1,
    };
  } else if (p <= 0.70) {
    // Stage 2: Gentle cross-glide to right side, reversing banking angle
    const t = Math.max(0, Math.min(1, (p - 0.44) / (0.70 - 0.44)));
    const ease = t * t * (3 - 2 * t);
    return {
      x: -sideX + (sideX - -sideX) * ease,
      y: -0.02 + (0.02 - -0.02) * ease,
      z: 0.15,
      rotX: -0.04 + (0.04 - -0.04) * ease,
      rotY: 0.42 + (-0.42 - 0.42) * ease,
      rotZ: -0.01 + (0.01 - -0.01) * ease,
      scale: activeScale * 0.92 + (activeScale * 0.94 - activeScale * 0.92) * ease,
      opacity: 1,
    };
  } else if (p <= 0.86) {
    // Stage 3: Glide from right back to upper center above WhatIsCyberSec section
    const t = Math.max(0, Math.min(1, (p - 0.70) / (0.86 - 0.70)));
    const ease = t * t * (3 - 2 * t);
    return {
      x: sideX + (0.0 - sideX) * ease,
      y: 0.02 + (0.85 - 0.02) * ease,
      z: 0.15 + (-0.15 - 0.15) * ease,
      rotX: 0.04 + (0.12 - 0.04) * ease,
      rotY: -0.42 + (0.0 - -0.42) * ease,
      rotZ: 0.01 + (0.0 - 0.01) * ease,
      scale: activeScale * 0.94 + (initialScale * 1.05 - activeScale * 0.94) * ease,
      opacity: 1,
    };
  } else {
    // Stage 4: Outro / Near footer into upper atmospheric fog with smooth fade
    const t = Math.max(0, Math.min(1, (p - 0.86) / (1.0 - 0.86)));
    const ease = t * t * (3 - 2 * t);
    return {
      x: 0,
      y: 0.85 + (1.6 - 0.85) * ease,
      z: -0.15 + (-0.8 - -0.15) * ease,
      rotX: 0.12 + (0.04 - 0.12) * ease,
      rotY: 0.0,
      rotZ: 0.0,
      scale: initialScale * 1.05 + (initialScale * 0.65 - initialScale * 1.05) * ease,
      opacity: Math.max(0, 1.0 - ease),
    };
  }
}

export default function TenbinScrollShield() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    const canvas = canvasRef.current;
    let animationFrameId: number;
    let isDestroyed = false;

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    camera.position.set(0, 0, 7.5);

    const getTargetPixelRatio = () => {
      const cap = window.innerWidth < 768 ? 1.25 : 1.5;
      return Math.min(window.devicePixelRatio || 1, cap);
    };

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: window.innerWidth >= 768,
      powerPreference: "high-performance",
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    // Cap pixel ratio (1.25 on mobile, 1.5 on desktop) to slash GPU fillrate overhead while preserving sharpness
    renderer.setPixelRatio(getTargetPixelRatio());
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;

    // 2. Lighting Rig
    const ambientLight = new THREE.AmbientLight(0x0e111a, 1.2);
    scene.add(ambientLight);

    // Right Key Light: Vibrant Cyber Orange for the orange shield side
    const orangeKeyLight = new THREE.DirectionalLight(0xff7900, 4.2);
    orangeKeyLight.position.set(5, 3, 4);
    scene.add(orangeKeyLight);

    // Left Key Light: Titanium Cool Silver/White for the chrome side
    const silverKeyLight = new THREE.DirectionalLight(0xe2e8f0, 3.2);
    silverKeyLight.position.set(-5, 3, 4);
    scene.add(silverKeyLight);

    // Bottom Rim Light
    const rimLight = new THREE.PointLight(0xff9533, 2.0, 15);
    rimLight.position.set(0, -4, 2);
    scene.add(rimLight);

    // Mouse Tracking Interactive Spotlight
    const mouseSpotLight = new THREE.PointLight(0xffffff, 3.0, 10);
    mouseSpotLight.position.set(0, 0, 4);
    scene.add(mouseSpotLight);

    // 3. Central Shield Group
    const shieldRootGroup = new THREE.Group();
    scene.add(shieldRootGroup);

    const shieldInnerGroup = new THREE.Group();
    shieldRootGroup.add(shieldInnerGroup);

    // Material references for opacity transitions
    let frontMaterial: THREE.MeshStandardMaterial | null = null;
    let depthMaterial: THREE.MeshBasicMaterial | null = null;
    let meshGeometry: THREE.BufferGeometry | null = null;

    // Load Club Logo Texture
    const textureLoader = new THREE.TextureLoader();
    textureLoader.load(
      "/images/csc-3d-shield.png",
      (texture) => {
        if (isDestroyed) return;
        texture.generateMipmaps = true;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.colorSpace = THREE.SRGBColorSpace;

        const planeWidth = 3.6;
        const planeHeight = planeWidth * (1011 / 1024);
        meshGeometry = new THREE.PlaneGeometry(planeWidth, planeHeight, 1, 1);

        // Front Face Material
        frontMaterial = new THREE.MeshStandardMaterial({
          map: texture,
          transparent: true,
          alphaTest: 0.02,
          roughness: 0.22,
          metalness: 0.75,
          side: THREE.FrontSide,
        });

        const shieldMesh = new THREE.Mesh(meshGeometry, frontMaterial);
        shieldInnerGroup.add(shieldMesh);

        // Bevel Silhouette Layer (physical 3D thickness with lightweight BasicMaterial)
        depthMaterial = new THREE.MeshBasicMaterial({
          map: texture,
          color: 0x111622,
          transparent: true,
          alphaTest: 0.05,
          side: THREE.FrontSide,
        });

        for (let i = 1; i <= 2; i++) {
          const depthMesh = new THREE.Mesh(meshGeometry, depthMaterial);
          depthMesh.position.z = -i * 0.04;
          depthMesh.scale.set(1 - i * 0.005, 1 - i * 0.005, 1);
          shieldInnerGroup.add(depthMesh);
        }
      },
      undefined,
      (err) => console.error("Error loading club shield texture:", err)
    );

    // 4. Tenbin-style Cyber HUD Orbiting Rings
    const ringsGroup = new THREE.Group();
    shieldInnerGroup.add(ringsGroup);

    // Ring 1: Glowing Cyber Ring
    const ring1Geo = new THREE.RingGeometry(2.45, 2.47, 48);
    const ring1Mat = new THREE.MeshBasicMaterial({
      color: 0xff7900,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
    });
    const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
    ring1.rotation.x = Math.PI / 3.2;
    ring1.rotation.y = Math.PI / 8;
    ringsGroup.add(ring1);

    // Ring 2: Outer Segmented Cyan-Silver Ring
    const ring2Geo = new THREE.RingGeometry(3.05, 3.07, 48);
    const ring2Mat = new THREE.MeshBasicMaterial({
      color: 0xcbd5e1,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.25,
    });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.x = -Math.PI / 4;
    ring2.rotation.y = -Math.PI / 6;
    ringsGroup.add(ring2);

    // 5. Floating Cyber Particle Field (Tenbin dust & embers)
    const particleCount = window.innerWidth < 768 ? 45 : 100;
    const particleGeo = new THREE.BufferGeometry();
    const particlePos = new Float32Array(particleCount * 3);
    const particleColors = new Float32Array(particleCount * 3);

    const orangeColor = new THREE.Color(0xff7900);
    const silverColor = new THREE.Color(0xe2e8f0);

    for (let i = 0; i < particleCount; i++) {
      particlePos[i * 3] = (Math.random() - 0.5) * 16;
      particlePos[i * 3 + 1] = (Math.random() - 0.5) * 14;
      particlePos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1;

      const c = Math.random() > 0.4 ? orangeColor : silverColor;
      particleColors[i * 3] = c.r;
      particleColors[i * 3 + 1] = c.g;
      particleColors[i * 3 + 2] = c.b;
    }

    particleGeo.setAttribute("position", new THREE.BufferAttribute(particlePos, 3));
    particleGeo.setAttribute("color", new THREE.BufferAttribute(particleColors, 3));

    const particleMat = new THREE.PointsMaterial({
      size: 0.045,
      vertexColors: true,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
    });
    const particlePoints = new THREE.Points(particleGeo, particleMat);
    scene.add(particlePoints);

    // 6. Interactive Mouse Parallax Tracking
    const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
    const handleMouseMove = (e: MouseEvent) => {
      mouse.targetX = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.targetY = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("mousemove", handleMouseMove, { passive: true });

    // 7. Dynamic Interpolation State
    let isDesktop = window.innerWidth >= 1024;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const current = {
      x: 0,
      y: isDesktop ? 0.65 : 0.52,
      z: 0,
      rotX: 0,
      rotY: 0,
      rotZ: 0,
      scale: isDesktop ? 0.72 : 0.55,
      opacity: 1,
    };

    // Cached scroll bounds to prevent layout thrashing inside requestAnimationFrame
    let cachedMaxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight
    );

    const updateMaxScroll = () => {
      cachedMaxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
    };

    const layoutTimer = setTimeout(updateMaxScroll, 400);
    const resizeObserver = new ResizeObserver(updateMaxScroll);
    resizeObserver.observe(document.documentElement);

    // 8. High-Performance Render Loop with Delta-Time Independence
    const clock = new THREE.Clock();
    let wasVisible = true;

    const animate = () => {
      if (isDestroyed || document.hidden) return;
      animationFrameId = requestAnimationFrame(animate);

      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsedTime = clock.getElapsedTime();

      // Mouse lerp with delta time
      const mouseDamping = 1 - Math.exp(-10 * delta);
      mouse.x += (mouse.targetX - mouse.x) * mouseDamping;
      mouse.y += (mouse.targetY - mouse.y) * mouseDamping;

      // Update interactive mouse spotlight
      mouseSpotLight.position.x = mouse.x * 4;
      mouseSpotLight.position.y = mouse.y * 3;

      // Calculate instantaneous scroll progress mapped across page length
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const progress = Math.min(1, Math.max(0, scrollY / cachedMaxScroll));

      // Retrieve target coordinates from piecewise choreography function
      const target = getTargetState(progress, isDesktop);

      // Delta-time independent exponential damping for silky-smooth scroll tracking
      const scrollDamping = 1 - Math.exp(-7.5 * delta);
      current.x += (target.x - current.x) * scrollDamping;
      current.y += (target.y - current.y) * scrollDamping;
      current.z += (target.z - current.z) * scrollDamping;
      current.rotX += (target.rotX - current.rotX) * scrollDamping;
      current.rotY += (target.rotY - current.rotY) * scrollDamping;
      current.rotZ += (target.rotZ - current.rotZ) * scrollDamping;
      current.scale += (target.scale - current.scale) * scrollDamping;
      current.opacity += (target.opacity - current.opacity) * scrollDamping;

      // Subtle hover oscillation (disabled when reduced motion is preferred)
      const hoverY = prefersReducedMotion ? 0 : Math.sin(elapsedTime * 1.5) * 0.035;

      // Apply coordinates
      shieldRootGroup.position.x = current.x;
      shieldRootGroup.position.y = current.y + hoverY;
      shieldRootGroup.position.z = current.z;

      // Combined rotation (scroll choreography + mouse parallax)
      shieldRootGroup.rotation.x = current.rotX + mouse.y * 0.16;
      shieldRootGroup.rotation.y = current.rotY + mouse.x * 0.24;
      shieldRootGroup.rotation.z = current.rotZ;

      shieldRootGroup.scale.set(current.scale, current.scale, current.scale);

      // Smooth opacity updates for outro
      const safeOpacity = Math.max(0, Math.min(1, current.opacity));
      if (frontMaterial) {
        frontMaterial.opacity = safeOpacity;
      }
      if (depthMaterial) {
        depthMaterial.opacity = safeOpacity;
      }
      ring1Mat.opacity = 0.45 * safeOpacity;
      ring2Mat.opacity = 0.25 * safeOpacity;
      particleMat.opacity = 0.6 * safeOpacity;

      const isNowVisible = safeOpacity > 0.005;
      shieldRootGroup.visible = isNowVisible;

      if (!isNowVisible) {
        if (wasVisible) {
          wasVisible = false;
          renderer.clear();
        }
        return;
      }
      wasVisible = true;

      if (!prefersReducedMotion) {
        // Rotate Cyber HUD Rings
        ring1.rotation.z += 0.005;
        ring2.rotation.z -= 0.003;

        // Drift cyber particles
        particlePoints.rotation.y = elapsedTime * 0.02;
      }

      renderer.render(scene, camera);
    };

    const handleVisibilityChange = () => {
      if (!document.hidden && !isDestroyed) {
        clock.getDelta();
        cancelAnimationFrame(animationFrameId);
        animate();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    animate();

    // 9. Resize Handler
    const handleResize = () => {
      if (!canvas) return;
      isDesktop = window.innerWidth >= 1024;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(getTargetPixelRatio());
      updateMaxScroll();
    };

    window.addEventListener("resize", handleResize);

    // 10. Cleanup
    return () => {
      isDestroyed = true;
      cancelAnimationFrame(animationFrameId);
      clearTimeout(layoutTimer);
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("resize", handleResize);

      // GPU Resource Cleanup
      if (meshGeometry) meshGeometry.dispose();
      if (frontMaterial) frontMaterial.dispose();
      if (depthMaterial) depthMaterial.dispose();
      ring1Geo.dispose();
      ring1Mat.dispose();
      ring2Geo.dispose();
      ring2Mat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-20 pointer-events-none h-screen w-screen overflow-hidden"
      style={{
        contain: "strict",
        transform: "translateZ(0)",
      }}
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
        style={{ width: "100%", height: "100%" }}
      />
    </div>
  );
}
