import { analyzeClientRequest } from '../services/aiService.js';

export async function analyzeRequest(req, res, next) {
  try {
    const { rawRequest, projectHint, forceDemo } = req.validatedBody;
    const result = await analyzeClientRequest({ rawRequest, projectHint, forceDemo });

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}
