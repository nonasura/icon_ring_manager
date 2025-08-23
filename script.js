class ImageComposer {
    constructor() {
        this.canvas = document.getElementById('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.baseImage = null;
        this.overlayImage = null;
        this.settings = {
            x: 0,
            y: 0,
            scale: 1,
            rotation: 0
        };
        
        this.baseSettings = {
            x: 0,
            y: 0,
            scale: 1,
            rotation: 0
        };
        
        this.outputShape = 'square';
        this.backgroundColor = null; // 背景色（null = 透過）
        
        this.initializeEventListeners();
        this.updateCanvas();
    }

    initializeEventListeners() {
        // ファイル入力のイベントリスナー
        document.getElementById('baseImage').addEventListener('change', (e) => {
            this.loadImage(e.target.files[0], 'base');
        });

        document.getElementById('overlayImage').addEventListener('change', (e) => {
            this.loadImage(e.target.files[0], 'overlay');
        });

        // オーバーレイコントロールのイベントリスナー
        this.setupSlider('overlayX', 'x', 'overlay');
        this.setupSlider('overlayY', 'y', 'overlay');
        this.setupSlider('overlayScale', 'scale', 'overlay');
        this.setupSlider('overlayRotation', 'rotation', 'overlay');
        
        // ベース画像コントロールのイベントリスナー
        this.setupSlider('baseX', 'x', 'base');
        this.setupSlider('baseY', 'y', 'base');
        this.setupSlider('baseScale', 'scale', 'base');
        this.setupSlider('baseRotation', 'rotation', 'base');
        
        // 出力形状の選択
        document.querySelectorAll('input[name="outputShape"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                this.outputShape = e.target.value;
                this.updateCanvasSize();
                // 出力形状が変わったら重ね合わせ画像のサイズも再調整
                if (this.overlayImage) {
                    this.setOverlayDefaultSize();
                }
                this.updateCanvas();
            });
        });

        // 微調整ボタンのイベントリスナー
        this.setupFineControls();
        
        // プリセットボタンのイベントリスナー
        this.setupPresetControls();
        
        // 統合リセットボタンのイベントリスナー
        this.setupUnifiedResetControls();
        
        // タブ切り替えのイベントリスナー
        this.setupTabNavigation();
        
        // 背景色設定のイベントリスナー
        this.setupBackgroundControls();

        // ボタンのイベントリスナー
        document.getElementById('generateDownloadBtn').addEventListener('click', () => {
            this.generateAndDownloadImage();
        });

        document.getElementById('clearBtn').addEventListener('click', () => {
            this.clearCanvas();
        });
    }

    setupSlider(sliderId, property, target = 'overlay') {
        const slider = document.getElementById(sliderId);
        const numberInput = document.getElementById(sliderId + 'Input');
        
        // スライダーのイベント
        slider.addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            this.updateProperty(property, value, target);
            numberInput.value = value;
        });
        
        // 数値入力のイベント
        numberInput.addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            if (!isNaN(value)) {
                this.updateProperty(property, value, target);
                slider.value = value;
            }
        });
    }

    updateProperty(property, value, target = 'overlay') {
        if (target === 'base') {
            this.baseSettings[property] = value;
        } else {
            this.settings[property] = value;
        }
        
        // リアルタイムでキャンバスを更新
        if (this.baseImage) {
            this.updateCanvas();
        }
    }

    setupFineControls() {
        const fineButtons = document.querySelectorAll('.fine-btn');
        fineButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const target = btn.dataset.target;
                const delta = parseFloat(btn.dataset.delta);
                const propInfo = this.getPropertyFromTarget(target);
                
                const slider = document.getElementById(target);
                const numberInput = document.getElementById(target + 'Input');
                const currentValue = parseFloat(slider.value);
                let newValue = currentValue + delta;
                
                // 範囲チェック
                const min = parseFloat(slider.min);
                const max = parseFloat(slider.max);
                newValue = Math.max(min, Math.min(max, newValue));
                
                this.updateProperty(propInfo.property, newValue, propInfo.target);
                slider.value = newValue;
                numberInput.value = newValue;
            });
        });
    }

    setupPresetControls() {
        const presetButtons = document.querySelectorAll('.preset-btn');
        presetButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const target = btn.dataset.target;
                const value = parseFloat(btn.dataset.value);
                const propInfo = this.getPropertyFromTarget(target);
                
                const slider = document.getElementById(target);
                const numberInput = document.getElementById(target + 'Input');
                
                this.updateProperty(propInfo.property, value, propInfo.target);
                slider.value = value;
                numberInput.value = value;
            });
        });
    }

    setupTabNavigation() {
        const tabButtons = document.querySelectorAll('.tab-button');
        const tabPanels = document.querySelectorAll('.tab-panel');
        
        tabButtons.forEach(button => {
            button.addEventListener('click', () => {
                const targetTab = button.dataset.tab;
                
                // すべてのタブボタンからactiveクラスを削除
                tabButtons.forEach(btn => btn.classList.remove('active'));
                // すべてのタブパネルからactiveクラスを削除
                tabPanels.forEach(panel => panel.classList.remove('active'));
                
                // クリックされたタブボタンにactiveクラスを追加
                button.classList.add('active');
                // 対応するタブパネルにactiveクラスを追加
                document.getElementById(targetTab + '-tab').classList.add('active');
            });
        });
    }

    setupUnifiedResetControls() {
        // ベース画像リセットボタン
        document.getElementById('baseResetBtn').addEventListener('click', () => {
            this.resetBaseSettings();
        });
        
        // 重ね合わせ画像リセットボタン
        document.getElementById('overlayResetBtn').addEventListener('click', () => {
            this.resetOverlaySettings();
        });
    }

    setupBackgroundControls() {
        // 背景タイプの選択
        document.querySelectorAll('input[name="backgroundType"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                if (e.target.value === 'transparent') {
                    this.backgroundColor = null;
                } else {
                    this.backgroundColor = document.getElementById('backgroundColor').value;
                }
                this.updateCanvas();
            });
        });
        
        // 背景色の選択
        document.getElementById('backgroundColor').addEventListener('input', (e) => {
            if (document.getElementById('bgColor').checked) {
                this.backgroundColor = e.target.value;
                this.updateCanvas();
            }
        });
        
        // リサイズハンドラーを設定
        this.setupResizeHandler();
    }
    
    setupResizeHandler() {
        let resizeTimeout;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(() => {
                if (this.baseImage && this.outputShape === 'square') {
                    this.updateCanvasSize();
                    if (this.overlayImage) {
                        this.setOverlayDefaultSize();
                    }
                    this.updateCanvas();
                }
            }, 250);
        });
    }

    resetBaseSettings() {
        // 重ね合わせ画像の設定を一時保存
        const overlaySettings = { ...this.settings };
        
        // ベース画像の設定をリセット
        this.baseSettings = { x: 0, y: 0, scale: 1, rotation: 0 };
        
        // UIをリセット
        document.getElementById('baseX').value = 0;
        document.getElementById('baseXInput').value = 0;
        document.getElementById('baseY').value = 0;
        document.getElementById('baseYInput').value = 0;
        document.getElementById('baseScale').value = 1;
        document.getElementById('baseScaleInput').value = 1;
        document.getElementById('baseRotation').value = 0;
        document.getElementById('baseRotationInput').value = 0;
        
        // キャンバスを更新
        this.updateCanvas();
        
        // 重ね合わせ画像の設定を復元
        this.settings = overlaySettings;
        
        // 重ね合わせ画像のUIも復元
        if (this.overlayImage) {
            document.getElementById('overlayX').value = this.settings.x;
            document.getElementById('overlayXInput').value = this.settings.x;
            document.getElementById('overlayY').value = this.settings.y;
            document.getElementById('overlayYInput').value = this.settings.y;
            document.getElementById('overlayScale').value = this.settings.scale;
            document.getElementById('overlayScaleInput').value = this.settings.scale;
            document.getElementById('overlayRotation').value = this.settings.rotation;
            document.getElementById('overlayRotationInput').value = this.settings.rotation;
            
            // 最終的なキャンバス更新
            this.updateCanvas();
        }
    }

    resetOverlaySettings() {
        // 重ね合わせ画像の設定をリセット（最初の読み込み時のデフォルトサイズに）
        if (this.overlayImage && this.baseImage) {
            // 最初の読み込み時のデフォルトサイズを計算
            let targetWidth;
            
            if (this.outputShape === 'square') {
                targetWidth = this.canvas.width;
            } else {
                targetWidth = this.canvas.width;
            }
            
            // 重ね合わせ画像をキャンバス幅の98%サイズにする
            const defaultScale = (targetWidth * 0.98) / this.overlayImage.width;
            const finalScale = Math.max(0.1, Math.min(defaultScale, 2.0));
            
            // 中心位置を計算
            const scaledWidth = this.overlayImage.width * finalScale;
            const scaledHeight = this.overlayImage.height * finalScale;
            const centerX = (this.canvas.width - scaledWidth) / 2;
            const centerY = (this.canvas.height - scaledHeight) / 2;
            
            // 設定を更新
            this.settings = { x: centerX, y: centerY, scale: finalScale, rotation: 0 };
            
            // UIを更新
            document.getElementById('overlayX').value = centerX;
            document.getElementById('overlayXInput').value = Math.round(centerX);
            document.getElementById('overlayY').value = centerY;
            document.getElementById('overlayYInput').value = Math.round(centerY);
            document.getElementById('overlayScale').value = finalScale;
            document.getElementById('overlayScaleInput').value = finalScale.toFixed(3);
            document.getElementById('overlayRotation').value = 0;
            document.getElementById('overlayRotationInput').value = 0;
        } else {
            // 重ね合わせ画像がない場合は初期値にリセット
            this.settings = { x: 0, y: 0, scale: 1, rotation: 0 };
            
            // UIをリセット
            document.getElementById('overlayX').value = 0;
            document.getElementById('overlayXInput').value = 0;
            document.getElementById('overlayY').value = 0;
            document.getElementById('overlayYInput').value = 0;
            document.getElementById('overlayScale').value = 1;
            document.getElementById('overlayScaleInput').value = 1;
            document.getElementById('overlayRotation').value = 0;
            document.getElementById('overlayRotationInput').value = 0;
        }
        
        // キャンバスを更新
        this.updateCanvas();
    }

    getPropertyFromTarget(target) {
        const mapping = {
            'overlayX': { property: 'x', target: 'overlay' },
            'overlayY': { property: 'y', target: 'overlay' },
            'overlayScale': { property: 'scale', target: 'overlay' },
            'overlayRotation': { property: 'rotation', target: 'overlay' },
            'baseX': { property: 'x', target: 'base' },
            'baseY': { property: 'y', target: 'base' },
            'baseScale': { property: 'scale', target: 'base' },
            'baseRotation': { property: 'rotation', target: 'base' }
        };
        return mapping[target];
    }

    loadImage(file, type) {
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                if (type === 'base') {
                    this.baseImage = img;
                    this.displayPreview(img, 'basePreview');
                    // キャンバスサイズを更新
                    this.updateCanvasSize();
                    // ベース画像が読み込まれた後、重ね合わせ画像があればサイズ調整
                    if (this.overlayImage) {
                        this.setOverlayDefaultSize();
                    }
                } else {
                    this.overlayImage = img;
                    this.displayPreview(img, 'overlayPreview');
                    // スライダーの最大値を更新
                    this.updateSliderRanges();
                    // 重ね合わせ画像のデフォルトサイズを設定（キャンバスサイズ確定後）
                    if (this.baseImage) {
                        this.setOverlayDefaultSize();
                    }
                }
                
                this.updateCanvas();
                this.updateGenerateButton();
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    displayPreview(img, containerId) {
        const container = document.getElementById(containerId);
        container.innerHTML = '';
        
        const previewImg = img.cloneNode();
        previewImg.style.maxWidth = '100%';
        previewImg.style.maxHeight = '150px';
        container.appendChild(previewImg);
    }

    updateCanvasSize() {
        if (!this.baseImage) return;
        
        let width, height;
        
        if (this.outputShape === 'square') {
            // 正方形モード - 元画像の短い辺に合わせて正方形にクロップ
            const minDimension = Math.min(this.baseImage.width, this.baseImage.height);
            
            // スマホ時は画面幅の80%、最大512px、デスクトップ時は最大512px
            const isMobile = window.innerWidth <= 768;
            let maxSize;
            if (isMobile) {
                maxSize = Math.min(window.innerWidth * 0.8, 512);
            } else {
                maxSize = 512;
            }
            
            width = height = Math.min(maxSize, minDimension);
        } else {
            // 元画像サイズモード
            width = this.baseImage.width;
            height = this.baseImage.height;
            
            // 最大サイズを制限
            const maxWidth = 800;
            const maxHeight = 600;
            
            if (width > maxWidth || height > maxHeight) {
                const ratio = Math.min(maxWidth / width, maxHeight / height);
                width = width * ratio;
                height = height * ratio;
            }
        }
        
        this.canvas.width = width;
        this.canvas.height = height;
        this.canvas.style.width = width + 'px';
        this.canvas.style.height = height + 'px';
        
        // スライダー範囲を更新
        this.updateSliderRanges();
    }

    setOverlayDefaultSize() {
        if (!this.baseImage || !this.overlayImage) return;
        
        // プレビューキャンバスのサイズに基づいて計算
        let targetWidth;
        
        if (this.outputShape === 'square') {
            // 正方形モードでは、キャンバスの幅に合わせる（正方形なので幅=高さ）
            targetWidth = this.canvas.width;
        } else {
            // 元画像モードでは、キャンバスの幅に合わせる
            targetWidth = this.canvas.width;
        }
        
        // 重ね合わせ画像をキャンバス幅の98%サイズにする（ほぼフルサイズ）
        const defaultScale = (targetWidth * 0.98) / this.overlayImage.width;
        
        // スケールを適切な範囲に制限（0.1〜2.0）
        const finalScale = Math.max(0.1, Math.min(defaultScale, 2.0));
        
        // 中心位置を計算
        const scaledWidth = this.overlayImage.width * finalScale;
        const scaledHeight = this.overlayImage.height * finalScale;
        const centerX = (this.canvas.width - scaledWidth) / 2;
        const centerY = (this.canvas.height - scaledHeight) / 2;
        
        // UIとデータを更新
        this.settings.scale = finalScale;
        this.settings.x = centerX;
        this.settings.y = centerY;
        
        document.getElementById('overlayScale').value = finalScale;
        document.getElementById('overlayScaleInput').value = finalScale.toFixed(3);
        document.getElementById('overlayX').value = centerX;
        document.getElementById('overlayXInput').value = Math.round(centerX);
        document.getElementById('overlayY').value = centerY;
        document.getElementById('overlayYInput').value = Math.round(centerY);
    }

    updateSliderRanges() {
        if (!this.baseImage) return;
        
        const xSlider = document.getElementById('overlayX');
        const ySlider = document.getElementById('overlayY');
        const xInput = document.getElementById('overlayXInput');
        const yInput = document.getElementById('overlayYInput');
        
        // より広い範囲を設定（マイナス値も含む）
        const maxX = this.canvas.width + 500;
        const maxY = this.canvas.height + 500;
        const minX = -500;
        const minY = -500;
        
        xSlider.max = maxX;
        ySlider.max = maxY;
        xSlider.min = minX;
        ySlider.min = minY;
        
        xInput.max = maxX;
        yInput.max = maxY;
        xInput.min = minX;
        yInput.min = minY;
    }

    updateCanvas() {
        // キャンバスをクリア
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 背景色を描画
        if (this.backgroundColor) {
            this.ctx.fillStyle = this.backgroundColor;
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        }
        
        // ベース画像を描画
        if (this.baseImage) {
            this.ctx.save();
            
            if (this.outputShape === 'square') {
                // 正方形モードでは、元画像の中央部分を正方形に切り出し
                const minDimension = Math.min(this.baseImage.width, this.baseImage.height);
                
                // ベース画像のスケールを適用した切り出しサイズ
                const scaledDimension = minDimension / this.baseSettings.scale;
                
                // 切り出し開始位置を計算（中央から切り出し + ユーザー調整）
                const sourceX = (this.baseImage.width - scaledDimension) / 2 - this.baseSettings.x;
                const sourceY = (this.baseImage.height - scaledDimension) / 2 - this.baseSettings.y;
                
                // 回転を適用
                if (this.baseSettings.rotation !== 0) {
                    this.ctx.translate(this.canvas.width / 2, this.canvas.height / 2);
                    this.ctx.rotate((this.baseSettings.rotation * Math.PI) / 180);
                    this.ctx.translate(-this.canvas.width / 2, -this.canvas.height / 2);
                }
                
                // 正方形部分を切り出して描画
                this.ctx.drawImage(
                    this.baseImage,
                    sourceX, sourceY, scaledDimension, scaledDimension, // 切り出し範囲（スケール適用）
                    0, 0, this.canvas.width, this.canvas.height  // 描画先
                );
            } else {
                // 元画像サイズモードでは、全体を描画
                const scaleX = this.canvas.width / this.baseImage.width;
                const scaleY = this.canvas.height / this.baseImage.height;
                
                const baseWidth = this.baseImage.width * scaleX * this.baseSettings.scale;
                const baseHeight = this.baseImage.height * scaleY * this.baseSettings.scale;
                
                // 回転を適用
                if (this.baseSettings.rotation !== 0) {
                    const centerX = this.baseSettings.x + baseWidth / 2;
                    const centerY = this.baseSettings.y + baseHeight / 2;
                    this.ctx.translate(centerX, centerY);
                    this.ctx.rotate((this.baseSettings.rotation * Math.PI) / 180);
                    this.ctx.translate(-centerX, -centerY);
                }
                
                this.ctx.drawImage(
                    this.baseImage,
                    this.baseSettings.x,
                    this.baseSettings.y,
                    baseWidth,
                    baseHeight
                );
            }
            
            this.ctx.restore();
        }
        
        // オーバーレイ画像を描画
        if (this.overlayImage) {
            this.ctx.save();
            
            // スケールとサイズを計算
            const scaledWidth = this.overlayImage.width * this.settings.scale;
            const scaledHeight = this.overlayImage.height * this.settings.scale;
            
            // 回転の中心点を計算
            const centerX = this.settings.x + scaledWidth / 2;
            const centerY = this.settings.y + scaledHeight / 2;
            
            // 回転を適用
            this.ctx.translate(centerX, centerY);
            this.ctx.rotate((this.settings.rotation * Math.PI) / 180);
            
            // 画像を描画（中心点を基準に）
            this.ctx.drawImage(
                this.overlayImage,
                -scaledWidth / 2,
                -scaledHeight / 2,
                scaledWidth,
                scaledHeight
            );
            
            this.ctx.restore();
        }
    }

    generateAndDownloadImage() {
        if (!this.baseImage || !this.overlayImage) {
            alert('ベース画像と重ね合わせ画像の両方を選択してください。');
            return;
        }
        
        // 現在の設定を保存（座標リセットを防ぐため）
        const currentSettings = { ...this.settings };
        const currentBaseSettings = { ...this.baseSettings };
        const currentBackgroundColor = this.backgroundColor;
        
        // 高解像度で画像を生成
        const tempCanvas = document.createElement('canvas');
        const tempCtx = tempCanvas.getContext('2d');
        
        // 出力サイズを決定
        if (this.outputShape === 'square') {
            // 正方形モードでは、元画像の短い辺のサイズを1024pxで出力
            const minDimension = Math.min(this.baseImage.width, this.baseImage.height);
            tempCanvas.width = tempCanvas.height = 1024;
        } else {
            tempCanvas.width = this.baseImage.width;
            tempCanvas.height = this.baseImage.height;
        }
        
        // 背景色を描画
        if (this.backgroundColor) {
            tempCtx.fillStyle = this.backgroundColor;
            tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
        }
        
        // ベース画像を描画
        tempCtx.save();
        if (this.outputShape === 'square') {
            // 正方形モードでは、元画像の中央部分を正方形に切り出し
            const minDimension = Math.min(this.baseImage.width, this.baseImage.height);
            
            // ベース画像のスケールを適用した切り出しサイズ
            const scaledDimension = minDimension / this.baseSettings.scale;
            
            // プレビューでの調整を元画像のスケールに変換（プレビューと出力で同じ計算を使用）
            const sourceX = (this.baseImage.width - scaledDimension) / 2 - this.baseSettings.x;
            const sourceY = (this.baseImage.height - scaledDimension) / 2 - this.baseSettings.y;
            
            // 回転を適用
            if (this.baseSettings.rotation !== 0) {
                tempCtx.translate(512, 512); // 1024x1024の中心
                tempCtx.rotate((this.baseSettings.rotation * Math.PI) / 180);
                tempCtx.translate(-512, -512);
            }
            
            // 正方形部分を切り出して1024x1024で描画
            tempCtx.drawImage(
                this.baseImage,
                sourceX, sourceY, scaledDimension, scaledDimension, // 切り出し範囲（スケール適用）
                0, 0, 1024, 1024  // 1024x1024で出力
            );
        } else {
            // 元画像サイズモードでは、全体を描画
            const baseWidth = this.baseImage.width * this.baseSettings.scale;
            const baseHeight = this.baseImage.height * this.baseSettings.scale;
            const baseX = this.baseSettings.x;
            const baseY = this.baseSettings.y;
            
            // 回転を適用
            if (this.baseSettings.rotation !== 0) {
                const centerX = baseX + baseWidth / 2;
                const centerY = baseY + baseHeight / 2;
                tempCtx.translate(centerX, centerY);
                tempCtx.rotate((this.baseSettings.rotation * Math.PI) / 180);
                tempCtx.translate(-centerX, -centerY);
            }
            
            tempCtx.drawImage(
                this.baseImage,
                baseX,
                baseY,
                baseWidth,
                baseHeight
            );
        }
        tempCtx.restore();
        
        // オーバーレイ画像を描画
        tempCtx.save();
        
        if (this.outputShape === 'square') {
            // 正方形モードでのオーバーレイ画像描画
            const scaledWidth = this.overlayImage.width * this.settings.scale;
            const scaledHeight = this.overlayImage.height * this.settings.scale;
            
            // プレビューから出力へのスケール変換
            const outputScale = 1024 / this.canvas.width;
            
            // 回転の中心点を計算
            const centerX = (this.settings.x + scaledWidth / 2) * outputScale;
            const centerY = (this.settings.y + scaledHeight / 2) * outputScale;
            
            // 回転を適用
            tempCtx.translate(centerX, centerY);
            tempCtx.rotate((this.settings.rotation * Math.PI) / 180);
            
            // 画像を描画
            tempCtx.drawImage(
                this.overlayImage,
                -(scaledWidth * outputScale) / 2,
                -(scaledHeight * outputScale) / 2,
                scaledWidth * outputScale,
                scaledHeight * outputScale
            );
        } else {
            // 元画像サイズモードでのオーバーレイ画像描画
            const scaledWidth = this.overlayImage.width * this.settings.scale;
            const scaledHeight = this.overlayImage.height * this.settings.scale;
            
            // 回転の中心点を計算
            const centerX = this.settings.x + scaledWidth / 2;
            const centerY = this.settings.y + scaledHeight / 2;
            
            // 回転を適用
            tempCtx.translate(centerX, centerY);
            tempCtx.rotate((this.settings.rotation * Math.PI) / 180);
            
            // 画像を描画
            tempCtx.drawImage(
                this.overlayImage,
                -scaledWidth / 2,
                -scaledHeight / 2,
                scaledWidth,
                scaledHeight
            );
        }
        
        tempCtx.restore();
        
        // 結果をメインキャンバスに表示（プレビューは変更しない）
        // プレビューはupdateCanvas()で管理されているため、ここでは更新しない
        
        // 画像を保存
        const imageData = tempCanvas.toDataURL('image/png');
        
        // スマホ時は新しい画面で開く、PC時はダウンロード
        const isMobile = window.innerWidth <= 768;
        
        if (isMobile) {
            // スマホ時は新しい画面で開く
            const newWindow = window.open();
            newWindow.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>生成された画像</title>
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <style>
                        body {
                            margin: 0;
                            padding: 20px;
                            background: #f8f9fa;
                            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
                            text-align: center;
                        }
                        .image-container {
                            background: white;
                            border-radius: 12px;
                            padding: 20px;
                            box-shadow: 0 4px 15px rgba(0,0,0,0.1);
                            margin-bottom: 20px;
                        }
                        .image-container img {
                            max-width: 100%;
                            height: auto;
                            border-radius: 8px;
                        }
                        .button-container {
                            display: flex;
                            gap: 15px;
                            justify-content: center;
                            flex-wrap: wrap;
                        }
                        .btn {
                            padding: 12px 24px;
                            border: none;
                            border-radius: 8px;
                            font-size: 1em;
                            font-weight: 600;
                            cursor: pointer;
                            text-decoration: none;
                            display: inline-block;
                            transition: all 0.2s ease;
                        }
                        .btn-primary {
                            background: #007bff;
                            color: white;
                        }
                        .btn-primary:hover {
                            background: #0056b3;
                        }
                        .btn-secondary {
                            background: #6c757d;
                            color: white;
                        }
                        .btn-secondary:hover {
                            background: #5a6268;
                        }
                    </style>
                </head>
                <body>
                    <div class="image-container">
                        <img src="${imageData}" alt="生成された画像">
                    </div>
                    <div class="button-container">
                        <a href="${imageData}" download="composed_image_${Date.now()}.png" class="btn btn-primary">画像をダウンロード</a>
                        <button onclick="window.close()" class="btn btn-secondary">閉じる</button>
                    </div>
                </body>
                </html>
            `);
            newWindow.document.close();
        } else {
            // PC時は直接ダウンロード
            const link = document.createElement('a');
            link.download = `composed_image_${Date.now()}.png`;
            link.href = imageData;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
        
        // 設定を復元（座標リセットを防ぐため）
        this.settings = currentSettings;
        this.baseSettings = currentBaseSettings;
        this.backgroundColor = currentBackgroundColor;
    }

    clearCanvas() {
        // 画像をクリア
        this.baseImage = null;
        this.overlayImage = null;

        
        // プレビューをクリア
        document.getElementById('basePreview').innerHTML = '';
        document.getElementById('overlayPreview').innerHTML = '';
        
        // ファイル入力をリセット
        document.getElementById('baseImage').value = '';
        document.getElementById('overlayImage').value = '';
        
        // スライダーと数値入力をリセット
        document.getElementById('overlayX').value = 0;
        document.getElementById('overlayXInput').value = 0;
        document.getElementById('overlayY').value = 0;
        document.getElementById('overlayYInput').value = 0;
        document.getElementById('overlayScale').value = 1;
        document.getElementById('overlayScaleInput').value = 1;
        document.getElementById('overlayRotation').value = 0;
        document.getElementById('overlayRotationInput').value = 0;
        
        document.getElementById('baseX').value = 0;
        document.getElementById('baseXInput').value = 0;
        document.getElementById('baseY').value = 0;
        document.getElementById('baseYInput').value = 0;
        document.getElementById('baseScale').value = 1;
        document.getElementById('baseScaleInput').value = 1;
        document.getElementById('baseRotation').value = 0;
        document.getElementById('baseRotationInput').value = 0;
        
        // 背景色設定をリセット
        document.getElementById('bgTransparent').checked = true;
        document.getElementById('backgroundColor').value = '#ffffff';
        
        // 設定をリセット
        this.settings = { x: 0, y: 0, scale: 1, rotation: 0 };
        this.baseSettings = { x: 0, y: 0, scale: 1, rotation: 0 };
        this.backgroundColor = null;
        
        // キャンバスをクリア
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // ボタンの状態を更新
        this.updateGenerateButton();
    }

    updateGenerateButton() {
        const generateBtn = document.getElementById('generateDownloadBtn');
        generateBtn.disabled = !(this.baseImage && this.overlayImage);
    }
}

// アプリケーションを初期化
document.addEventListener('DOMContentLoaded', () => {
    const app = new ImageComposer();
    
    // モバイルジェスチャー機能を追加
    new MobileGestureHandler(app);
});

// ドラッグ&ドロップ機能を追加
document.addEventListener('DOMContentLoaded', () => {
    const uploadAreas = document.querySelectorAll('.upload-area');
    
    uploadAreas.forEach((area, index) => {
        const fileInput = area.querySelector('.file-input');
        
        // ドラッグオーバーの処理
        area.addEventListener('dragover', (e) => {
            e.preventDefault();
            area.style.backgroundColor = '#f0f8ff';
            area.style.borderColor = '#007bff';
        });
        
        // ドラッグリーブの処理
        area.addEventListener('dragleave', (e) => {
            e.preventDefault();
            area.style.backgroundColor = '';
            area.style.borderColor = '';
        });
        
        // ドロップの処理
        area.addEventListener('drop', (e) => {
            e.preventDefault();
            area.style.backgroundColor = '';
            area.style.borderColor = '';
            
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                fileInput.files = files;
                fileInput.dispatchEvent(new Event('change'));
            }
        });
    });
});

// モバイルジェスチャーハンドラークラス
class MobileGestureHandler {
    constructor(imageComposer) {
        this.app = imageComposer;
        this.canvas = imageComposer.canvas;
        this.isTouch = false;
        this.lastTouchDistance = 0;
        this.lastTouchCenter = { x: 0, y: 0 };
        this.isDragging = false;
        this.dragStart = { x: 0, y: 0 };
        this.dragOffset = { x: 0, y: 0 };
        
        this.initializeTouchEvents();
        this.addTouchClasses();
    }

    addTouchClasses() {
        // タッチデバイス用のクラスを追加
        const interactiveElements = document.querySelectorAll('.btn, .fine-btn, .preset-btn, .file-label');
        interactiveElements.forEach(element => {
            element.classList.add('touch-optimized');
        });
    }

    initializeTouchEvents() {
        // キャンバスでのタッチイベント
        this.canvas.addEventListener('touchstart', this.handleTouchStart.bind(this), { passive: false });
        this.canvas.addEventListener('touchmove', this.handleTouchMove.bind(this), { passive: false });
        this.canvas.addEventListener('touchend', this.handleTouchEnd.bind(this), { passive: false });

        // ズーム防止（キャンバス外）
        document.addEventListener('gesturestart', (e) => e.preventDefault());
        document.addEventListener('gesturechange', (e) => e.preventDefault());
        document.addEventListener('gestureend', (e) => e.preventDefault());
    }

    handleTouchStart(e) {
        e.preventDefault();
        this.isTouch = true;
        
        if (e.touches.length === 1) {
            // 単一タッチ - ドラッグ開始
            const touch = e.touches[0];
            const rect = this.canvas.getBoundingClientRect();
            this.dragStart = {
                x: touch.clientX - rect.left,
                y: touch.clientY - rect.top
            };
            this.dragOffset = {
                x: this.app.settings.x,
                y: this.app.settings.y
            };
            this.isDragging = true;
        } else if (e.touches.length === 2) {
            // ピンチジェスチャー開始
            this.isDragging = false;
            const touch1 = e.touches[0];
            const touch2 = e.touches[1];
            
            this.lastTouchDistance = this.getTouchDistance(touch1, touch2);
            this.lastTouchCenter = this.getTouchCenter(touch1, touch2);
        }
    }

    handleTouchMove(e) {
        e.preventDefault();
        
        if (!this.app.overlayImage) return;

        if (e.touches.length === 1 && this.isDragging) {
            // ドラッグ移動
            const touch = e.touches[0];
            const rect = this.canvas.getBoundingClientRect();
            const currentPos = {
                x: touch.clientX - rect.left,
                y: touch.clientY - rect.top
            };
            
            const deltaX = currentPos.x - this.dragStart.x;
            const deltaY = currentPos.y - this.dragStart.y;
            
            let newX = this.dragOffset.x + deltaX;
            let newY = this.dragOffset.y + deltaY;
            
            // 範囲制限（マイナス値も許容）
            const minX = -500;
            const minY = -500;
            const maxX = this.canvas.width + 500;
            const maxY = this.canvas.height + 500;
            
            newX = Math.max(minX, Math.min(newX, maxX));
            newY = Math.max(minY, Math.min(newY, maxY));
            
            this.updatePosition(newX, newY);
            
        } else if (e.touches.length === 2) {
            // ピンチズーム
            const touch1 = e.touches[0];
            const touch2 = e.touches[1];
            
            const currentDistance = this.getTouchDistance(touch1, touch2);
            const currentCenter = this.getTouchCenter(touch1, touch2);
            
            // スケール変更
            const scaleChange = currentDistance / this.lastTouchDistance;
            let newScale = this.app.settings.scale * scaleChange;
            newScale = Math.max(0.1, Math.min(5, newScale));
            
            this.updateScale(newScale);
            
            this.lastTouchDistance = currentDistance;
            this.lastTouchCenter = currentCenter;
        }
    }

    handleTouchEnd(e) {
        e.preventDefault();
        
        if (e.touches.length === 0) {
            this.isDragging = false;
            this.isTouch = false;
        }
    }

    getTouchDistance(touch1, touch2) {
        const dx = touch2.clientX - touch1.clientX;
        const dy = touch2.clientY - touch1.clientY;
        return Math.sqrt(dx * dx + dy * dy);
    }

    getTouchCenter(touch1, touch2) {
        return {
            x: (touch1.clientX + touch2.clientX) / 2,
            y: (touch1.clientY + touch2.clientY) / 2
        };
    }

    updatePosition(x, y) {
        this.app.settings.x = x;
        this.app.settings.y = y;
        
        // UI更新
        document.getElementById('overlayX').value = x;
        document.getElementById('overlayXInput').value = Math.round(x);
        document.getElementById('overlayY').value = y;
        document.getElementById('overlayYInput').value = Math.round(y);
        
        this.app.updateCanvas();
    }

    updateScale(scale) {
        this.app.settings.scale = scale;
        
        // UI更新
        document.getElementById('overlayScale').value = scale;
        document.getElementById('overlayScaleInput').value = scale.toFixed(2);
        
        this.app.updateCanvas();
    }
}
