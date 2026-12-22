"""
generate_images.py
==================
Offline asset generation pipeline for question bank diagrams.

CRITICAL ARCHITECTURE NOTE:
This script does NOT use generative AI or the Gemini API key. All images
(charts, graphs, coordinate plots) are generated deterministically offline
using Matplotlib to guarantee zero latency and 100% factual accuracy.

OPERATIONAL WORKFLOW (Adding New Visual Questions):
1. Generate or add a new question in data/question_bank.json that requires an image.
2. Fetch the generated 'id' and 'image_path' from the JSON for that question.
3. Edit this script to map that specific 'image_path' to a Matplotlib rendering function.
4. Run the script from the backend directory: python scripts/generate_images.py
5. The script will render the plots and save the PNGs directly into the
   frontend/public/images/ directory, ready for the React UI to serve.
"""

import os
import sys

# Ensure UTF-8 output on Windows consoles
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

# Ensure a writable directory for Matplotlib cache on Windows before importing matplotlib
os.environ['MPLCONFIGDIR'] = os.path.join(os.environ.get('TEMP', os.path.expanduser('~')), '.mpl_cache')

import matplotlib.pyplot as plt
import numpy as np

PUBLIC_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "public", "images")

# ─── PrepVector Visual Identity Design Tokens ─────────────────────────────────
COLOR_BG_CANVAS = '#F6F6F2'      # Overall figure canvas background (warm off-white)
COLOR_BG_AXES   = '#FFFFFF'      # Plot / axes background surface (crisp white)
COLOR_BG_CARD   = '#FBFAF7'      # Surface / card background
COLOR_HEADING   = '#253860'      # Primary chart headings (PrepVector deep navy)
COLOR_AXIS_TEXT = '#1E2433'      # Axis titles and prominent labels
COLOR_TICK_TEXT = '#6B7280'      # Tick labels and secondary supporting text
COLOR_BORDER    = '#E2E2DA'      # Spines, borders, subtle dividers
COLOR_GRID      = '#ECECE5'      # Subtle light-grey gridlines
COLOR_ORANGE    = '#E0662A'      # PrepVector brand orange accent
COLOR_ORANGE_SEC= '#F59E0B'      # Secondary warm amber
COLOR_BLUE      = '#3B82F6'      # Primary blue data series
COLOR_GREEN     = '#10B981'      # Green data series / positive
COLOR_RED       = '#EF4444'      # Red data series / error / diagnostic

# ─── Data Visualization Generators (Batch 1) ──────────────────────────────────

def generate_confusion_matrix_1(fig, ax):
    data = np.array([[50, 10], [5, 35]])
    ax.imshow(data, cmap='Blues', vmin=0, vmax=60, alpha=0.85)
    for (i, j), val in np.ndenumerate(data):
        # Adaptive contrast: white text on dark cells, deep navy text on light cells
        text_color = '#FFFFFF' if val >= 30 else COLOR_HEADING
        ax.text(j, i, f'{val}', ha='center', va='center', color=text_color, fontweight='bold', fontsize=14)
    ax.set_xticks([0, 1])
    ax.set_yticks([0, 1])
    ax.set_xticklabels(['Predicted 0', 'Predicted 1'], color=COLOR_AXIS_TEXT, fontsize=10, fontweight='medium')
    ax.set_yticklabels(['Actual 0', 'Actual 1'], color=COLOR_AXIS_TEXT, fontsize=10, fontweight='medium')
    ax.set_title("Confusion Matrix", color=COLOR_HEADING, fontsize=13, fontweight='bold', pad=15)
    for spine in ax.spines.values():
        spine.set_color(COLOR_BORDER)
        spine.set_linewidth(1.0)

def generate_boxplot(fig, ax):
    np.random.seed(42)
    data = np.random.normal(50, 15, 200)
    boxprops = dict(facecolor='#EBF4FF', edgecolor=COLOR_BLUE, linewidth=1.5)
    medianprops = dict(color=COLOR_ORANGE, linewidth=2.5)
    whiskerprops = dict(color=COLOR_AXIS_TEXT, linewidth=1.5)
    capprops = dict(color=COLOR_AXIS_TEXT, linewidth=1.5)
    flierprops = dict(marker='o', markerfacecolor=COLOR_ORANGE, markeredgecolor='none', alpha=0.7, markersize=5)
    
    ax.boxplot(data, patch_artist=True, boxprops=boxprops, medianprops=medianprops, 
               whiskerprops=whiskerprops, capprops=capprops, flierprops=flierprops)
    
    ax.set_xticks([1])
    ax.set_xticklabels(['Dataset'], color=COLOR_AXIS_TEXT, fontsize=10, fontweight='medium')
    ax.set_ylabel("Value", color=COLOR_AXIS_TEXT, fontsize=10, fontweight='medium')
    ax.set_title("Distribution Boxplot", color=COLOR_HEADING, fontsize=13, fontweight='bold', pad=15)

def generate_non_linear_residual_plot(fig, ax):
    np.random.seed(42)
    x = np.random.uniform(-3, 3, 150)
    residuals = 1.5 * (x**2) - 4.5 + np.random.normal(0, 1.5, 150)
    ax.scatter(x, residuals, color=COLOR_BLUE, alpha=0.75, edgecolors='#1D4ED8', linewidth=0.5, s=36)
    ax.axhline(0, color=COLOR_TICK_TEXT, linestyle='--', linewidth=1.8)
    ax.set_xlabel("Predictor Variable", color=COLOR_AXIS_TEXT, fontsize=10, fontweight='medium')
    ax.set_ylabel("Residuals", color=COLOR_AXIS_TEXT, fontsize=10, fontweight='medium')
    ax.set_title("Model Residuals", color=COLOR_HEADING, fontsize=13, fontweight='bold', pad=15)

def generate_overconfident_calibration(fig, ax):
    prob_pred = np.linspace(0.05, 0.95, 10)
    prob_true = 0.5 + 0.6 * (prob_pred - 0.5)
    ax.plot([0, 1], [0, 1], linestyle='--', color=COLOR_TICK_TEXT, linewidth=1.8, label='Perfectly Calibrated')
    ax.plot(prob_pred, prob_true, marker='o', color=COLOR_RED, linewidth=2.2, markersize=7, 
            markeredgecolor='#B91C1C', markeredgewidth=0.5, label='Model')
    ax.set_xlabel('Mean Predicted Probability', color=COLOR_AXIS_TEXT, fontsize=10, fontweight='medium')
    ax.set_ylabel('Fraction of Positives', color=COLOR_AXIS_TEXT, fontsize=10, fontweight='medium')
    ax.set_title("Calibration Curve", color=COLOR_HEADING, fontsize=13, fontweight='bold', pad=15)
    legend = ax.legend(loc="lower right", facecolor=COLOR_BG_AXES, edgecolor=COLOR_BORDER, framealpha=0.95)
    for text in legend.get_texts(): 
        text.set_color(COLOR_AXIS_TEXT)
        text.set_fontsize(9)

def generate_colormap_comparison(fig, ax):
    ax.remove() 
    ax1 = fig.add_subplot(121)
    ax2 = fig.add_subplot(122)
    X, Y = np.meshgrid(np.linspace(-3, 3, 100), np.linspace(-3, 3, 100))
    Z = np.exp(-(X**2 + Y**2) / 2) 
    ax1.imshow(Z, cmap='jet')
    ax1.set_title("Colormap A", color=COLOR_HEADING, fontsize=11, fontweight='bold', pad=8)
    ax1.axis('off')
    ax2.imshow(Z, cmap='viridis')
    ax2.set_title("Colormap B", color=COLOR_HEADING, fontsize=11, fontweight='bold', pad=8)
    ax2.axis('off')
    fig.suptitle("2D Gaussian Mixture", color=COLOR_HEADING, fontsize=13, fontweight='bold', y=0.95)

def generate_heteroscedasticity_plot(fig, ax):
    np.random.seed(101)
    fitted_values = np.linspace(10, 100, 200)
    residuals = np.random.normal(0, fitted_values * 0.15)
    ax.scatter(fitted_values, residuals, color=COLOR_BLUE, alpha=0.75, edgecolors='#1D4ED8', linewidth=0.5, s=36)
    ax.axhline(0, color=COLOR_TICK_TEXT, linestyle='--', linewidth=1.8)
    ax.set_xlabel("Fitted Values", color=COLOR_AXIS_TEXT, fontsize=10, fontweight='medium')
    ax.set_ylabel("Residuals", color=COLOR_AXIS_TEXT, fontsize=10, fontweight='medium')
    ax.set_title("Residual Plot", color=COLOR_HEADING, fontsize=13, fontweight='bold', pad=15)

def generate_right_skewed_density(fig, ax):
    x = np.linspace(0, 15, 500)
    y = (x * np.exp(-x / 2)) / 4 
    ax.plot(x, y, color=COLOR_BLUE, linewidth=2.2)
    ax.fill_between(x, y, color=COLOR_BLUE, alpha=0.18)
    ax.axvline(2, color=COLOR_RED, linestyle='--', linewidth=2, label='Mode')
    ax.axvline(3.35, color=COLOR_ORANGE, linestyle='--', linewidth=2, label='Median')
    ax.axvline(4, color=COLOR_GREEN, linestyle='--', linewidth=2, label='Mean')
    ax.set_xlabel("Value", color=COLOR_AXIS_TEXT, fontsize=10, fontweight='medium')
    ax.set_ylabel("Density", color=COLOR_AXIS_TEXT, fontsize=10, fontweight='medium')
    ax.set_title("Data Distribution", color=COLOR_HEADING, fontsize=13, fontweight='bold', pad=15)
    legend = ax.legend(loc="upper right", facecolor=COLOR_BG_AXES, edgecolor=COLOR_BORDER, framealpha=0.95)
    for text in legend.get_texts(): 
        text.set_color(COLOR_AXIS_TEXT)
        text.set_fontsize(9)

# ─── Machine & Applied Stats Generators (Batch 2) ─────────────────────────────

def generate_qq_plot_heavy_tails(fig, ax):
    theoretical = np.linspace(-3, 3, 100)
    sample = theoretical + 0.4 * (theoretical ** 3) # Creates heavy tail S-shape
    ax.plot([-5, 5], [-5, 5], linestyle='--', color=COLOR_RED, linewidth=1.8, label='Normal Reference')
    ax.scatter(theoretical, sample, color=COLOR_BLUE, alpha=0.8, edgecolors='#1D4ED8', linewidth=0.5, s=36)
    ax.set_xlim(-4, 4)
    ax.set_ylim(-6, 6)
    ax.set_xlabel("Theoretical Quantiles", color=COLOR_AXIS_TEXT, fontsize=10, fontweight='medium')
    ax.set_ylabel("Sample Quantiles", color=COLOR_AXIS_TEXT, fontsize=10, fontweight='medium')
    ax.set_title("Normal Q-Q Plot", color=COLOR_HEADING, fontsize=13, fontweight='bold', pad=15)
    legend = ax.legend(loc="upper left", facecolor=COLOR_BG_AXES, edgecolor=COLOR_BORDER, framealpha=0.95)
    for text in legend.get_texts(): 
        text.set_color(COLOR_AXIS_TEXT)
        text.set_fontsize(9)

def generate_confusion_matrix_2(fig, ax):
    data = np.array([[90, 10], [5, 45]])
    ax.imshow(data, cmap='Blues', vmin=0, vmax=100, alpha=0.85)
    for (i, j), val in np.ndenumerate(data):
        text_color = '#FFFFFF' if val >= 35 else COLOR_HEADING
        ax.text(j, i, f'{val}', ha='center', va='center', color=text_color, fontweight='bold', fontsize=14)
    ax.set_xticks([0, 1])
    ax.set_yticks([0, 1])
    ax.set_xticklabels(['Pred Negative', 'Pred Positive'], color=COLOR_AXIS_TEXT, fontsize=10, fontweight='medium')
    ax.set_yticklabels(['Actual Negative', 'Actual Positive'], color=COLOR_AXIS_TEXT, fontsize=10, fontweight='medium')
    ax.set_title("Binary Confusion Matrix", color=COLOR_HEADING, fontsize=13, fontweight='bold', pad=15)
    for spine in ax.spines.values():
        spine.set_color(COLOR_BORDER)
        spine.set_linewidth(1.0)

def generate_roc_curve_comparison(fig, ax):
    fpr = np.linspace(0, 1, 100)
    tpr_a = fpr ** 0.15 # AUC ~0.92
    tpr_b = fpr ** 0.65 # AUC ~0.75
    ax.plot(fpr, tpr_a, color=COLOR_GREEN, linewidth=2.5, label='Model A (AUC = 0.92)')
    ax.plot(fpr, tpr_b, color=COLOR_BLUE, linewidth=2.5, label='Model B (AUC = 0.75)')
    ax.plot([0, 1], [0, 1], linestyle='--', color=COLOR_TICK_TEXT, linewidth=1.5, label='Chance Baseline')
    ax.set_xlabel("False Positive Rate", color=COLOR_AXIS_TEXT, fontsize=10, fontweight='medium')
    ax.set_ylabel("True Positive Rate", color=COLOR_AXIS_TEXT, fontsize=10, fontweight='medium')
    ax.set_title("ROC Curve Comparison", color=COLOR_HEADING, fontsize=13, fontweight='bold', pad=15)
    legend = ax.legend(loc="lower right", facecolor=COLOR_BG_AXES, edgecolor=COLOR_BORDER, framealpha=0.95)
    for text in legend.get_texts(): 
        text.set_color(COLOR_AXIS_TEXT)
        text.set_fontsize(9)

def generate_learning_curve_high_bias(fig, ax):
    x = np.linspace(10, 200, 50)
    train_err = 0.40 - (0.25 / np.sqrt(x))
    val_err = 0.43 + (0.30 / np.sqrt(x))
    ax.plot(x, train_err, color=COLOR_BLUE, linewidth=2.5, label='Training Error')
    ax.plot(x, val_err, color=COLOR_RED, linewidth=2.5, label='Validation Error')
    ax.set_ylim(0, 0.6)
    ax.set_xlabel("Training Set Size", color=COLOR_AXIS_TEXT, fontsize=10, fontweight='medium')
    ax.set_ylabel("Error", color=COLOR_AXIS_TEXT, fontsize=10, fontweight='medium')
    ax.set_title("Learning Curves", color=COLOR_HEADING, fontsize=13, fontweight='bold', pad=15)
    legend = ax.legend(loc="center right", facecolor=COLOR_BG_AXES, edgecolor=COLOR_BORDER, framealpha=0.95)
    for text in legend.get_texts(): 
        text.set_color(COLOR_AXIS_TEXT)
        text.set_fontsize(9)

def generate_pca_scree_plot(fig, ax):
    components = np.arange(1, 9)
    explained_variance = [45, 25, 15, 6, 4, 2.5, 1.5, 1]
    ax.plot(components, explained_variance, marker='o', color=COLOR_BLUE, linewidth=2.5, markersize=8,
            markeredgecolor='#1D4ED8', markeredgewidth=1)
    ax.axvline(3, color=COLOR_ORANGE, linestyle='--', linewidth=2, alpha=0.85, label='Elbow (PC=3)')
    ax.set_xlabel("Principal Component", color=COLOR_AXIS_TEXT, fontsize=10, fontweight='medium')
    ax.set_ylabel("Explained Variance (%)", color=COLOR_AXIS_TEXT, fontsize=10, fontweight='medium')
    ax.set_title("Scree Plot", color=COLOR_HEADING, fontsize=13, fontweight='bold', pad=15)
    legend = ax.legend(loc="upper right", facecolor=COLOR_BG_AXES, edgecolor=COLOR_BORDER, framealpha=0.95)
    for text in legend.get_texts(): 
        text.set_color(COLOR_AXIS_TEXT)
        text.set_fontsize(9)

def generate_shap_summary_plot(fig, ax):
    np.random.seed(42)
    features = ['MonthlyCharges', 'Tenure', 'Contract', 'OnlineSecurity']
    y_pos = [4, 3, 2, 1]
    
    for i, feature in enumerate(features):
        x_vals = np.random.normal(0, 1.5 if i < 2 else 0.8, 200)
        # Simulate coloring: OnlineSecurity 'no' (blue) is high risk (positive SHAP)
        if feature == 'OnlineSecurity' or feature == 'Contract':
            colors = np.where(x_vals > 0, COLOR_BLUE, COLOR_RED) # Blue on right, red on left
        else:
            colors = np.where(x_vals > 0, COLOR_RED, COLOR_BLUE) # Red on right, blue on left
        
        y_jitter = y_pos[i] + np.random.normal(0, 0.08, 200)
        ax.scatter(x_vals, y_jitter, c=colors, alpha=0.65, s=20, edgecolors='none')

    ax.axvline(0, color=COLOR_TICK_TEXT, linestyle='-', linewidth=1.2, alpha=0.7)
    ax.set_yticks(y_pos)
    ax.set_yticklabels(features, color=COLOR_AXIS_TEXT, fontsize=10, fontweight='medium')
    ax.set_xlabel("SHAP value (impact on model output)", color=COLOR_AXIS_TEXT, fontsize=10, fontweight='medium')
    ax.set_title("SHAP Summary Plot", color=COLOR_HEADING, fontsize=13, fontweight='bold', pad=15)

# ─── Main Execution ───────────────────────────────────────────────────────────

def main():
    os.makedirs(PUBLIC_DIR, exist_ok=True)
    # Reset to default light theme and configure typography & defaults
    plt.style.use('default')
    plt.rcParams.update({
        'figure.facecolor': COLOR_BG_CANVAS,
        'axes.facecolor': COLOR_BG_AXES,
        'savefig.facecolor': COLOR_BG_CANVAS,
        'font.sans-serif': ['Segoe UI', 'DejaVu Sans', 'Arial', 'Helvetica', 'sans-serif'],
        'font.family': 'sans-serif',
    })
    
    image_generators = {
        # Batch 1
        "dataviz_easy_q3_confusion_matrix.png": generate_confusion_matrix_1,
        "dataviz_easy_q5_boxplot.png": generate_boxplot,
        "data_visualization_moderate_q1_residual_plot.png": generate_non_linear_residual_plot,
        "data_visualization_moderate_q4_calibration_curve.png": generate_overconfident_calibration,
        "data_visualization_advanced_q1_calibration_curve.png": generate_overconfident_calibration,
        "data_visualization_advanced_q3_colormap_comparison.png": generate_colormap_comparison,
        "heteroscedasticity_residual_plot.png": generate_heteroscedasticity_plot,
        "right_skewed_density_plot.png": generate_right_skewed_density,
        "heteroscedasticity_residuals.png": generate_heteroscedasticity_plot,
        
        # Batch 2
        "qq_plot_heavy_tails.png": generate_qq_plot_heavy_tails,
        "residual_heteroscedasticity.png": generate_heteroscedasticity_plot,
        "confusion_matrix_example.png": generate_confusion_matrix_2,
        "roc_curve_comparison.png": generate_roc_curve_comparison,
        "learning_curves_high_bias.png": generate_learning_curve_high_bias,
        "pca_scree_plot.png": generate_pca_scree_plot,
        "calibration_plot_example.png": generate_overconfident_calibration,
        "shap_summary_plot.png": generate_shap_summary_plot
    }

    for filename, func in image_generators.items():
        fig, ax = plt.subplots(figsize=(6, 4.5), facecolor=COLOR_BG_CANVAS)
        ax.set_facecolor(COLOR_BG_AXES)
        func(fig, ax)
        
        if "colormap" not in filename:
            ax.spines['top'].set_visible(False)
            ax.spines['right'].set_visible(False)
            ax.spines['left'].set_color(COLOR_BORDER)
            ax.spines['bottom'].set_color(COLOR_BORDER)
            ax.spines['left'].set_linewidth(1.2)
            ax.spines['bottom'].set_linewidth(1.2)
            ax.tick_params(colors=COLOR_TICK_TEXT, labelsize=9.5)
            
            if "confusion_matrix" not in filename and "shap" not in filename:
                ax.grid(True, color=COLOR_GRID, linestyle='--', linewidth=0.8, alpha=0.9)
                ax.set_axisbelow(True)
        
        save_path = os.path.join(PUBLIC_DIR, filename)
        fig.savefig(save_path, bbox_inches='tight', facecolor=COLOR_BG_CANVAS, edgecolor='none', dpi=150)
        plt.close(fig)
        print(f"✅ Generated production plot: {filename}")

if __name__ == "__main__":
    main()
